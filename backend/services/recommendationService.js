const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Favorite = require('../models/Favorite');
const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const { haversineDistance } = require('../utils/geoUtils');

/**
 * Mathematical Jaccard Similarity: J(A, B) = |A ∩ B| / |A ∪ B|
 * Returns similarity score between 0.0 and 1.0
 */
function calculateJaccardSimilarity(setA, setB) {
  if (!setA || !setB || setA.size === 0 || setB.size === 0) return 0.0;

  let intersectionCount = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersectionCount++;
    }
  }

  const unionSize = new Set([...setA, ...setB]).size;
  if (unionSize === 0) return 0.0;

  return Number((intersectionCount / unionSize).toFixed(4));
}

/**
 * Extract interaction item IDs (categories, services, skills) for a given customer.
 * Considers bookings, 4+ star reviews, and favorites.
 */
async function getCustomerInteractionSet(customerId) {
  const itemSet = new Set();
  const categorySet = new Set();

  // 1. Past Bookings
  const bookings = await Booking.find({ customer: customerId }).select('category service status');
  bookings.forEach((b) => {
    if (b.category) {
      itemSet.add(`cat:${String(b.category)}`);
      categorySet.add(String(b.category));
    }
    if (b.service) {
      itemSet.add(`svc:${String(b.service)}`);
    }
  });

  // 2. High Ratings / Reviews (ratings >= 4)
  const reviews = await Review.find({ customer: customerId, rating: { $gte: 4 } }).select('provider');
  for (const r of reviews) {
    itemSet.add(`prov:${String(r.provider)}`);
  }

  // 3. Favorites
  const favorites = await Favorite.find({ customer: customerId }).select('provider');
  for (const f of favorites) {
    itemSet.add(`prov:${String(f.provider)}`);
  }

  return { itemSet, categorySet };
}

/**
 * Generate Top-N Recommended Services for a Customer using Collaborative Jaccard Similarity
 * combined with Location Proximity and Provider Reputation scoring.
 *
 * @param {string} customerId - Target customer ObjectId
 * @param {object} options - { limit, latitude, longitude, radiusKm }
 * @returns {Promise<Array>} Top-N recommended services with match reasons
 */
async function getTopNRecommendations(customerId, options = {}) {
  const { limit = 4, latitude, longitude, radiusKm = 50 } = options;

  // Step 1: Build target customer's interaction profile
  const { itemSet: targetSet, categorySet: targetCategories } = await getCustomerInteractionSet(customerId);

  // Step 2: Retrieve all distinct other customers who have booking/favorite history
  const otherCustomerIds = await Booking.distinct('customer', {
    customer: { $ne: customerId }
  });

  // Step 3: Compute Jaccard Similarity J(A, B) for every peer customer
  const similarUsers = [];
  for (const otherId of otherCustomerIds) {
    const { itemSet: otherSet } = await getCustomerInteractionSet(otherId);
    const score = calculateJaccardSimilarity(targetSet, otherSet);
    if (score > 0.0) {
      similarUsers.push({ customerId: otherId, similarity: score });
    }
  }

  // Sort by highest Jaccard similarity
  similarUsers.sort((a, b) => b.similarity - a.similarity);
  const topSimilarUsers = similarUsers.slice(0, 10);

  // Step 4: Candidate services from similar users' successful bookings
  const candidateServiceIds = new Set();
  if (topSimilarUsers.length > 0) {
    const similarIds = topSimilarUsers.map((u) => u.customerId);
    const peerBookings = await Booking.find({
      customer: { $in: similarIds },
      status: { $in: ['completed', 'accepted'] }
    })
      .select('service')
      .limit(30);

    peerBookings.forEach((b) => {
      if (b.service) candidateServiceIds.add(String(b.service));
    });
  }

  // Step 5: If candidate services are sparse (cold start or new user),
  // fallback to top-rated services in user's interacted categories or overall top-rated
  let candidateServices = [];
  if (candidateServiceIds.size > 0) {
    candidateServices = await Service.find({
      _id: { $in: Array.from(candidateServiceIds) },
      isActive: true,
      moderationStatus: 'approved'
    })
      .populate('provider', 'name email phone avatar address privacySettings status isBanned')
      .populate('category', 'name icon slug industryGroup')
      .lean();
  }

  // Backfill with top-rated verified services if fewer than requested limit
  if (candidateServices.length < limit * 2) {
    const backfillQuery = {
      isActive: true,
      moderationStatus: 'approved'
    };
    if (targetCategories.size > 0) {
      backfillQuery.category = { $in: Array.from(targetCategories) };
    }
    const backfills = await Service.find(backfillQuery)
      .populate('provider', 'name email phone avatar address privacySettings status isBanned')
      .populate('category', 'name icon slug industryGroup')
      .sort({ createdAt: -1 })
      .limit(limit * 3)
      .lean();

    const existingIds = new Set(candidateServices.map((s) => String(s._id)));
    for (const bf of backfills) {
      if (!existingIds.has(String(bf._id))) {
        candidateServices.push(bf);
        existingIds.add(String(bf._id));
      }
    }
  }

  // Step 6: Score and Rank Candidates
  // Retrieve provider profiles for ratings, verification status, and location
  const providerIds = candidateServices.map((s) => s.provider?._id).filter(Boolean);
  const providerProfiles = await ProviderProfile.find({ user: { $in: providerIds } }).lean();
  const profileMap = new Map();
  providerProfiles.forEach((p) => profileMap.set(String(p.user), p));

  const scoredResults = [];

  for (const service of candidateServices) {
    const provider = service.provider;
    if (!provider || provider.status === 'suspended' || provider.isBanned) continue;

    const profile = profileMap.get(String(provider._id));
    if (!profile || profile.verificationStatus !== 'verified') continue;

    // Calculate distance if coordinates provided
    let distanceKm = null;
    let distanceScore = 1.0;
    if (latitude !== undefined && longitude !== undefined && !isNaN(parseFloat(latitude)) && !isNaN(parseFloat(longitude))) {
      const uLat = parseFloat(latitude);
      const uLng = parseFloat(longitude);
      const sLng = service.location?.coordinates?.[0] || profile.serviceLocation?.location?.coordinates?.[0] || 75.6027;
      const sLat = service.location?.coordinates?.[1] || profile.serviceLocation?.location?.coordinates?.[1] || 11.9866;

      distanceKm = haversineDistance(uLat, uLng, sLat, sLng);
      if (distanceKm !== null) {
        if (distanceKm > radiusKm) continue; // Out of radius
        distanceScore = Math.max(0.2, 1.0 - distanceKm / radiusKm);
      }
    }

    const ratingScore = (profile.ratings?.average || 4.5) / 5.0;
    const isPeerRecommended = candidateServiceIds.has(String(service._id));
    const recommendationWeight = isPeerRecommended ? 1.5 : 1.0;

    // Combined score = (Rating 40%) + (Distance 30%) + (Collaborative Jaccard Weight 30%)
    const finalScore = Number((ratingScore * 0.4 + distanceScore * 0.3 + recommendationWeight * 0.3).toFixed(3));

    let matchReason = 'Top-rated verified professional';
    if (isPeerRecommended) {
      matchReason = 'Recommended by users with similar booking history (Jaccard match)';
    } else if (targetCategories.has(String(service.category?._id))) {
      matchReason = `Matches your frequent interest in ${service.category?.name || 'services'}`;
    } else if (distanceKm !== null && distanceKm < 10) {
      matchReason = `Nearby expert (${distanceKm.toFixed(1)} km away)`;
    }

    scoredResults.push({
      ...service,
      provider: {
        _id: provider._id,
        name: provider.name,
        avatar: provider.avatar,
        verificationStatus: profile.verificationStatus,
        verificationBadges: profile.verificationBadges || {},
        professionType: profile.professionType || service.category?.name || 'Professional',
        rating: profile.ratings?.average || 5.0,
        reviewsCount: profile.ratings?.count || 0,
        experienceYears: profile.experienceYears || 0,
        hourlyRate: profile.hourlyRate || service.price
      },
      distanceKm,
      distanceFormatted: distanceKm !== null ? (distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`) : null,
      recommendationScore: finalScore,
      matchReason
    });
  }

  // Sort descending by finalScore and deduplicate by provider ID
  scoredResults.sort((a, b) => b.recommendationScore - a.recommendationScore);

  const uniqueRecommendations = [];
  const seenProviders = new Set();
  for (const item of scoredResults) {
    const pid = String(item.provider._id);
    if (!seenProviders.has(pid)) {
      seenProviders.add(pid);
      uniqueRecommendations.push(item);
      if (uniqueRecommendations.length >= limit) break;
    }
  }

  return uniqueRecommendations;
}

module.exports = {
  calculateJaccardSimilarity,
  getCustomerInteractionSet,
  getTopNRecommendations
};

