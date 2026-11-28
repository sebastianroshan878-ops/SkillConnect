const fs = require('fs');
let pdfLib = null;
try {
  pdfLib = require('pdf-parse');
} catch (e) {
  // Optional
}
const Document = require('../models/Document');

/**
 * String similarity algorithm (Dice's coefficient / Bigram matching)
 * for reliable fuzzy name comparison.
 */
function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, '');
  const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (s1 === s2) return 100;
  if (s1.length < 2 || s2.length < 2) return 0;

  const getBigrams = (str) => {
    const bigrams = new Set();
    for (let i = 0; i < str.length - 1; i++) {
      bigrams.add(str.substr(i, 2));
    }
    return bigrams;
  };

  const b1 = getBigrams(s1);
  const b2 = getBigrams(s2);
  let intersection = 0;

  b1.forEach((bigram) => {
    if (b2.has(bigram)) intersection++;
  });

  return Math.round((2.0 * intersection) / (b1.size + b2.size) * 100);
}

/**
 * Extract text from document buffer based on MIME type.
 * @param {Buffer} buffer - File buffer
 * @param {string} mimeType - MIME type
 * @returns {Promise<string>} Extracted text
 */
async function extractDocumentText(buffer, mimeType) {
  try {
    let extracted = '';
    if (mimeType === 'application/pdf' && pdfLib) {
      if (typeof pdfLib === 'function') {
        const data = await pdfLib(buffer);
        if (data && typeof data.text === 'string') {
          extracted = data.text;
        }
      } else if (pdfLib.PDFParse) {
        try {
          const parser = new pdfLib.PDFParse({ data: buffer });
          const res = await parser.getText();
          if (typeof res === 'string') {
            extracted = res;
          } else if (res && typeof res.text === 'string') {
            extracted = res.text;
          }
        } catch (parseErr) {
          // Fall through to regex extraction
        }
      }
    }
    if (!extracted) {
      // Extract alphanumeric sequences from buffer
      const textSample = buffer.toString('utf8');
      const matches = textSample.match(/[A-Za-z0-9\s.,-]{4,}/g);
      extracted = matches ? matches.join(' ') : '';
    }
    return String(extracted || '');
  } catch (error) {
    return '';
  }
}

/**
 * Extract dates found in text (DD/MM/YYYY, YYYY-MM-DD, Month DD YYYY, etc.)
 */
function extractDatesFromText(text) {
  if (!text) return [];
  const datePatterns = [
    /\b(0?[1-9]|[12][0-9]|3[01])[\/\-.](0?[1-9]|1[012])[\/\-.](19|20)\d\d\b/g,
    /\b(19|20)\d\d[\/\-.](0?[1-9]|1[012])[\/\-.](0?[1-9]|[12][0-9]|3[01])\b/g,
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+(?:19|20)\d\d\b/gi
  ];

  const found = new Set();
  datePatterns.forEach((regex) => {
    const matches = text.match(regex);
    if (matches) {
      matches.forEach((m) => found.add(m));
    }
  });

  return Array.from(found).slice(0, 5); // Return up to 5 dates
}

/**
 * Parse resume text for standard sections and skills
 */
function parseResumeSections(text) {
  const sections = [];
  const missing = [];
  const lower = (text || '').toLowerCase();

  const standardSections = {
    'Contact Information': ['email', 'phone', 'contact', 'mobile', 'address'],
    'Experience & Work History': ['experience', 'work history', 'employment', 'projects', 'roles'],
    'Education': ['education', 'academic', 'degree', 'diploma', 'university', 'college', 'school', 'sslc', 'hsc'],
    'Skills': ['skills', 'technologies', 'expertise', 'competencies', 'proficiencies'],
    'Certifications': ['certification', 'certificates', 'certified', 'licence', 'license']
  };

  for (const [sectionName, keywords] of Object.entries(standardSections)) {
    const present = keywords.some((kw) => lower.includes(kw));
    if (present) {
      sections.push(sectionName);
    } else {
      missing.push(sectionName);
    }
  }

  // Common technical and trade skill keywords
  const tradeSkillKeywords = [
    // Trade & Home Services
    'electrical', 'wiring', 'plumbing', 'pipe fitting', 'carpentry', 'woodwork',
    'painting', 'cleaning', 'masonry', 'welding', 'mechanic', 'ac repair', 'appliance repair',
    'troubleshooting', 'maintenance', 'installation', 'circuit', 'inspection', 'safety',
    // IT & Software
    'javascript', 'react', 'node', 'python', 'html', 'css', 'database', 'sql', 'mongodb',
    'typescript', 'next.js', 'vue', 'angular', 'flutter', 'react native', 'docker', 'kubernetes',
    'aws', 'cloud', 'cybersecurity', 'git', 'rest api', 'devops', 'linux',
    // Design & Media
    'figma', 'ui/ux', 'photoshop', 'illustrator', 'premiere pro', 'after effects', 'blender',
    'video editing', 'graphic design', 'animation', 'photography', '3d modeling', 'branding',
    // Driving & Logistics
    'commercial driving', 'heavy vehicle', 'chauffeur', 'defensive driving', 'logistics',
    'route planning', 'delivery', 'dispatch', 'fleet management',
    // Healthcare & Nursing
    'patient care', 'first aid', 'cpr', 'vital signs', 'geriatric care', 'nursing',
    'medication administration', 'physiotherapy', 'rehabilitation', 'infant care',
    // Education & Coaching
    'lesson planning', 'curriculum design', 'classroom management', 'mathematics',
    'physics', 'english', 'ielts', 'oet', 'stem', 'tutoring', 'mentoring',
    // Business & Finance
    'accounting', 'gst filing', 'taxation', 'tally', 'bookkeeping', 'financial analysis',
    'payroll', 'recruitment', 'legal drafting', 'contract law'
  ];

  const extractedSkills = tradeSkillKeywords.filter((skill) => lower.includes(skill));

  return { sections, missing, extractedSkills };
}

/**
 * Run comprehensive automated AI verification analysis on a document.
 * 
 * @param {Object} params
 * @param {Buffer} params.fileBuffer - Raw file buffer
 * @param {string} params.mimeType - MIME type
 * @param {string} params.fileHash - SHA-256 hash of the file
 * @param {string} params.documentType - Document type enum
 * @param {string} params.ownerId - Provider User ID
 * @param {string} params.ownerName - Provider User Full Name
 * @param {string} [params.currentDocId] - Current document ID if updating
 * @returns {Promise<Object>} Verification report object
 */
async function analyzeDocumentAuthenticity({
  fileBuffer,
  mimeType,
  fileHash,
  documentType,
  ownerId,
  ownerName,
  currentDocId
}) {
  const warnings = [];
  const suspicious = [];
  let confidenceScore = 85; // Baseline confidence

  // 1. Duplicate detection check across all documents in database
  const query = { fileHash };
  if (currentDocId) {
    query._id = { $ne: currentDocId };
  }
  const existingDoc = await Document.findOne(query).populate('owner', 'name email');

  let isDuplicate = false;
  let duplicateDocId = null;
  let duplicateOwnerId = null;

  if (existingDoc) {
    isDuplicate = true;
    duplicateDocId = existingDoc._id;
    duplicateOwnerId = existingDoc.owner?._id || existingDoc.owner;

    if (String(duplicateOwnerId) !== String(ownerId)) {
      suspicious.push(
        `DUPLICATE DETECTED: This identical document (SHA-256: ${fileHash.substring(0, 12)}...) was previously submitted by another user (${existingDoc.owner?.email || 'Unknown User'}).`
      );
      confidenceScore -= 40;
    } else {
      warnings.push('You previously uploaded an identical copy of this document.');
      confidenceScore -= 10;
    }
  }

  // 2. Extract text from document
  const extractedText = await extractDocumentText(fileBuffer, mimeType);
  const textLength = extractedText.length;
  const snippet = extractedText.substring(0, 300).trim();

  // 3. Name consistency matching
  let nameMatchScore = 0;
  let nameMatchStatus = 'not_detected';
  let detectedName = '';

  if (ownerName && extractedText.length > 20) {
    const nameParts = ownerName.trim().split(/\s+/).filter(Boolean);
    let matchedParts = 0;
    nameParts.forEach((part) => {
      if (new RegExp(`\\b${part}\\b`, 'i').test(extractedText)) {
        matchedParts++;
      }
    });

    if (matchedParts === nameParts.length) {
      nameMatchScore = 95;
      nameMatchStatus = 'exact_match';
      detectedName = ownerName;
    } else if (matchedParts > 0) {
      nameMatchScore = 70;
      nameMatchStatus = 'partial_match';
      detectedName = nameParts.filter((p) => new RegExp(`\\b${p}\\b`, 'i').test(extractedText)).join(' ');
      warnings.push(`Name partially matched. Extracted name components: "${detectedName}". Provider profile: "${ownerName}".`);
    } else {
      nameMatchScore = 20;
      nameMatchStatus = 'mismatch_or_undetected';
      if (documentType === 'id_proof' || documentType === 'resume') {
        warnings.push(`Registered name "${ownerName}" was not clearly identified in the document text.`);
        confidenceScore -= 15;
      }
    }
  }

  // 4. Date extraction
  const detectedDates = extractDatesFromText(extractedText);

  // 5. Section analysis for resume or certificate
  let detectedSections = [];
  let missingRequiredSections = [];
  let extractedSkills = [];

  if (documentType === 'resume') {
    const parsed = parseResumeSections(extractedText);
    detectedSections = parsed.sections;
    missingRequiredSections = parsed.missing;
    extractedSkills = parsed.extractedSkills;

    if (missingRequiredSections.includes('Experience & Work History')) {
      warnings.push('Resume is missing a dedicated Work Experience section.');
      confidenceScore -= 10;
    }
    if (missingRequiredSections.includes('Contact Information')) {
      warnings.push('Resume is missing standard contact details.');
      confidenceScore -= 10;
    }
  }

  // 6. Compute recommendation
  let recommendation = 'LOW_RISK_MANUAL_REVIEW_RECOMMENDED';
  if (isDuplicate && duplicateOwnerId && String(duplicateOwnerId) !== String(ownerId)) {
    recommendation = 'HIGH_RISK_POSSIBLE_TAMPERING_OR_DUPLICATE';
  } else if (confidenceScore < 50 || warnings.length >= 3) {
    recommendation = 'MEDIUM_RISK_INCONSISTENCIES_DETECTED';
  } else if (missingRequiredSections.length >= 2) {
    recommendation = 'REQUIRES_ADDITIONAL_DOCUMENTS';
  }

  // Bound confidence score between 10 and 100
  confidenceScore = Math.max(15, Math.min(100, confidenceScore));

  return {
    analyzedAt: new Date(),
    extractedTextLength: textLength,
    snippet,
    detectedName,
    nameMatchScore,
    nameMatchStatus,
    detectedDates,
    extractedSkills,
    detectedSections,
    missingRequiredSections,
    isDuplicate,
    duplicateDocumentId: duplicateDocId,
    duplicateOwnerId,
    inconsistencyWarnings: warnings,
    suspiciousIndicators: suspicious,
    confidenceScore,
    recommendation
  };
}

module.exports = {
  extractDocumentText,
  calculateSimilarity,
  analyzeDocumentAuthenticity
};
