const mongoose = require('mongoose');

const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    serviceCategoryName: {
      type: String,
      default: ''
    },
    isCustomCategory: {
      type: Boolean,
      default: false
    },
    customCategoryName: {
      type: String,
      default: ''
    },
    profileType: {
      type: String,
      enum: ['Individual', 'Institution'],
      default: 'Individual'
    },
    skills: {
      type: [String],
      default: []
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: 0
    },
    experienceDescription: {
      type: String,
      default: ''
    },
    bio: {
      type: String,
      default: ''
    },
    serviceLocation: {
      address: { type: String, default: '' },
      locality: { type: String, default: '' },
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: 'Kerala' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: 'India' },
      location: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point'
        },
        coordinates: {
          type: [Number], // [longitude, latitude]
          default: [75.6027, 11.9866] // Default Ulikkal, Kannur
        }
      }
    },
    serviceRadiusKm: {
      type: Number,
      default: 25,
      min: 1,
      max: 200
    },
    coverageAreas: [
      {
        name: { type: String, default: '' },
        district: { type: String, default: '' },
        state: { type: String, default: '' }
      }
    ],
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document'
    },
    documents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document'
      }
    ],
    verificationRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VerificationRequest'
    },
    hourlyRate: {
      type: Number,
      default: 0
    },
    averageRate: {
      type: Number,
      default: 0
    },
    minServiceCharge: {
      type: Number,
      default: 0
    },
    maxServiceCharge: {
      type: Number,
      default: 0
    },
    pricingUnit: {
      type: String,
      enum: ['Per Hour', 'Per Day', 'Per Visit', 'Per Project'],
      default: 'Per Hour'
    },
    estimatedDuration: {
      type: String,
      default: '1–2 hours'
    },
    resumeDocument: {
      url: { type: String, default: '' },
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      fileType: { type: String, default: '' },
      fileSize: { type: Number, default: 0 },
      uploadedAt: { type: Date },
      status: {
        type: String,
        enum: ['not_uploaded', 'uploaded', 'verified', 'rejected'],
        default: 'not_uploaded'
      }
    },
    governmentId: {
      idType: {
        type: String,
        enum: ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Driving License', 'Passport', 'Other Government ID', 'none'],
        default: 'none'
      },
      idNumberMasked: { type: String, default: '' },
      frontUrl: { type: String, default: '' },
      backUrl: { type: String, default: '' },
      status: {
        type: String,
        enum: ['Not Submitted', 'Pending', 'Approved', 'Rejected'],
        default: 'Not Submitted'
      },
      rejectionReason: { type: String, default: '' },
      submittedAt: { type: Date },
      reviewedAt: { type: Date },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      dpdpConsentGiven: { type: Boolean, default: false },
      dpdpConsentTimestamp: { type: Date }
    },
    startingPrice: {
      type: Number,
      default: 0
    },
    serviceCharges: {
      type: String,
      default: ''
    },
    verificationStatus: {
      type: String,
      enum: [
        'not_started',
        'pending',
        'identity_in_progress',
        'resume_under_review',
        'additional_info_required',
        'verified',
        'rejected',
        'not_submitted',
        'automated_checks_completed',
        'under_manual_review',
        'expired'
      ],
      default: 'pending'
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    additionalInfoRequested: {
      type: String,
      default: ''
    },
    verifiedAt: {
      type: Date
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    // Authorized Indian Identity Verification (UIDAI / DigiLocker / Cashfree / Surepass Compliant)
    identityVerification: {
      provider: { type: String, default: 'cashfree' }, // 'cashfree', 'surepass', 'digilocker'
      referenceId: { type: String, default: '' },
      idType: {
        type: String,
        enum: ['aadhaar', 'pan', 'voter_id', 'driving_license', 'none'],
        default: 'none'
      },
      maskedIdNumber: { type: String, default: '' }, // e.g. "XXXX-XXXX-1234" - NEVER store raw Aadhaar
      verifiedName: { type: String, default: '' },
      nameMatchScore: { type: Number, default: 0 },
      status: {
        type: String,
        enum: ['not_started', 'pending', 'verified', 'failed', 'additional_info_required'],
        default: 'not_started'
      },
      consentGiven: { type: Boolean, default: false },
      consentTimestamp: { type: Date },
      consentIp: { type: String, default: '' },
      verifiedAt: { type: Date },
      failureReason: { type: String, default: '' },
      rawProviderResponseSanitized: { type: Object, default: {} }
    },
    // Live Camera Selfie Verification
    liveSelfieVerification: {
      status: {
        type: String,
        enum: ['not_started', 'pending', 'verified', 'inconsistent', 'failed'],
        default: 'not_started'
      },
      submittedAt: { type: Date },
      livenessScore: { type: Number, default: 0 }, // 0 to 100
      faceMatchConfidence: { type: Number, default: 0 }, // 0 to 100
      reviewNotes: { type: String, default: '' },
      capturedViaCamera: { type: Boolean, default: true },
      temporarySelfieStored: { type: Boolean, default: false },
      storageFilename: { type: String, default: '' }
    },
    // Resume Security & Qualification Verification
    resumeVerification: {
      documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
      status: {
        type: String,
        enum: [
          'not_uploaded',
          'resume_uploaded',
          'resume_under_review',
          'resume_verified',
          'resume_rejected',
          'additional_info_required'
        ],
        default: 'not_uploaded'
      },
      uploadedAt: { type: Date },
      extractedName: { type: String, default: '' },
      nameMatchScore: { type: Number, default: 0 },
      detectedSkills: [{ type: String }],
      experienceYears: { type: Number, default: 0 },
      education: [{ type: String }],
      integrityPassed: { type: Boolean, default: false },
      malwareScanPassed: { type: Boolean, default: false },
      completenessScore: { type: Number, default: 0 },
      reviewNotes: { type: String, default: '' }
    },
    // Identity, Selfie, and Resume Consistency Review
    consistencyReview: {
      overallConsistencyScore: { type: Number, default: 0 }, // 0 to 100
      photoConsistencySignal: {
        type: String,
        enum: ['match', 'uncertain', 'mismatch', 'pending'],
        default: 'pending'
      },
      nameConsistencySignal: {
        type: String,
        enum: ['match', 'fuzzy_match', 'mismatch', 'pending'],
        default: 'pending'
      },
      skillConsistencySignal: {
        type: String,
        enum: ['aligned', 'partially_aligned', 'unaligned', 'pending'],
        default: 'pending'
      },
      automatedRecommendation: { type: String, default: 'PENDING_REVIEW' },
      manualReviewRequired: { type: Boolean, default: false },
      reviewNotes: { type: String, default: '' }
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    availabilitySchedule: {
      days: {
        type: [String],
        default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      },
      startTime: { type: String, default: '09:00' },
      endTime: { type: String, default: '18:00' }
    },
    portfolio: [
      {
        title: { type: String, default: '' },
        description: { type: String, default: '' },
        imageUrl: { type: String, default: '' },
        url: { type: String, default: '' },
        type: { type: String, enum: ['image', 'video'], default: 'image' },
        projectDate: { type: String, default: '' },
        clientName: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    certificates: [
      {
        title: { type: String, default: '' },
        fileUrl: { type: String, default: '' },
        issuedBy: { type: String, default: '' },
        issuedYear: { type: Number }
      }
    ],
    ratings: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 }
    },
    stats: {
      totalJobs: { type: Number, default: 0 },
      pendingRequests: { type: Number, default: 0 },
      acceptedJobs: { type: Number, default: 0 },
      completedJobs: { type: Number, default: 0 },
      totalEarnings: { type: Number, default: 0 }
    },
    // Universal Profession & Trust Verification Badges
    verificationBadges: {
      emailVerified: { type: Boolean, default: false },
      phoneVerified: { type: Boolean, default: false },
      identityVerified: { type: Boolean, default: false },
      resumeVerified: { type: Boolean, default: false },
      qualificationVerified: { type: Boolean, default: false },
      licenseVerified: { type: Boolean, default: false },
      profileVerified: { type: Boolean, default: false }
    },
    professionType: {
      type: String,
      default: '' // e.g., 'Driver', 'Software Developer', 'Electrician', 'Teacher', 'Nurse'
    },
    subcategories: {
      type: [String],
      default: []
    },
    licenseDetails: {
      licenseNumber: { type: String, default: '' },
      licenseType: { type: String, default: '' },
      issuedAuthority: { type: String, default: '' },
      expiryDate: { type: Date }
    },
    vehicleDetails: {
      vehicleType: { type: String, default: '' },
      registrationNumber: { type: String, default: '' },
      model: { type: String, default: '' }
    },
    portfolioLinks: {
      github: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      website: { type: String, default: '' },
      behance: { type: String, default: '' }
    },
    engagementPreferences: {
      type: [String],
      enum: ['one_time', 'hourly', 'daily', 'contract', 'freelance', 'full_time', 'remote', 'on_site'],
      default: ['one_time', 'hourly']
    },
    // Payout and Settlement Configuration (Cashfree Easy Split Vendor Mapping)
    payoutDetails: {
      accountHolderName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      accountNumberMasked: { type: String, default: '' },
      ifsc: { type: String, default: '' },
      bankName: { type: String, default: '' },
      upiId: { type: String, default: '' },
      vendorId: { type: String, default: '' }, // e.g. "CF_VND_..."
      vendorStatus: {
        type: String,
        enum: ['unregistered', 'pending', 'active', 'suspended'],
        default: 'unregistered'
      },
      settlementMode: {
        type: String,
        enum: ['bank_account', 'upi'],
        default: 'upi'
      },
      updatedAt: { type: Date }
    },
    isDemo: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

providerProfileSchema.index({ verificationStatus: 1 });
providerProfileSchema.index({ category: 1 });
providerProfileSchema.index({ 'serviceLocation.city': 1, 'serviceLocation.district': 1, 'serviceLocation.state': 1 });
providerProfileSchema.index({ 'serviceLocation.location': '2dsphere' });

module.exports = mongoose.model('ProviderProfile', providerProfileSchema);
