const fs = require('fs');
const zlib = require('zlib');
let pdfLib = null;
try {
  pdfLib = require('pdf-parse');
} catch (e) {
  // pdf-parse optional fallback
}

/**
 * SKILLCONNECT - RESUME SECURITY & QUALIFICATION VERIFICATION SERVICE
 *
 * Capabilities:
 * - PDF and DOCX binary structure & magic bytes validation
 * - Malware, script injection, macro, and exploit scanning
 * - DOCX native unzipping & XML text extraction (zero external dependencies)
 * - PDF semantic text extraction
 * - Information completeness scoring (skills, experience, qualifications, contact)
 * - Name consistency verification with profile and authorized KYC identity
 */

// Universal SkillConnect Skills Taxonomy for extraction
const TRADE_AND_TECH_SKILLS = [
  // Electrical
  'wiring', 'circuit', 'mcb', 'switchboard', 'inverter', 'solar', 'earthing', 'electrical',
  'generator', 'three phase', 'single phase', 'conduit', 'breaker', 'transformer',
  // Plumbing
  'plumbing', 'pipe', 'pvc', 'cpvc', 'drainage', 'sanitary', 'faucet', 'valve', 'leak',
  'pump', 'water heater', 'geyser', 'sewage', 'flushing', 'borewell',
  // Carpentry & Furniture
  'carpentry', 'woodwork', 'furniture', 'modular kitchen', 'cupboard', 'polishing', 'plywood',
  'framing', 'cabinet', 'interior fitting',
  // Painting & Finishing
  'painting', 'primer', 'emulsion', 'waterproofing', 'putty', 'texture', 'distemper',
  // AC & Appliances
  'ac repair', 'refrigerant', 'compressor', 'hvac', 'refrigerator', 'washing machine',
  'microwave', 'gas refill', 'air conditioning', 'filter cleaning',
  // Automobile & Driving
  'driving', 'heavy vehicle', 'light vehicle', 'chauffeur', 'mechanic', 'engine repair',
  'transmission', 'brake maintenance', 'alignment',
  // IT & Tech
  'javascript', 'react', 'node.js', 'python', 'html', 'css', 'sql', 'mongodb', 'docker',
  'full stack', 'web development', 'ui/ux', 'figma', 'api', 'express',
  // Healthcare & Caregiving
  'nursing', 'patient care', 'first aid', 'elderly care', 'vital signs', 'physiotherapy',
  // Education & Training
  'tutoring', 'mathematics', 'science', 'english', 'ielts', 'pedagogy', 'curriculum'
];

/**
 * Bigram String Similarity (Dice's Coefficient) for Name Matching
 */
function calculateNameSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, '');
  const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (s1 === s2) return 100;
  if (s1.includes(s2) || s2.includes(s1)) {
    const longer = Math.max(s1.length, s2.length);
    const shorter = Math.min(s1.length, s2.length);
    return Math.round((shorter / longer) * 95);
  }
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

  return Math.round(((2.0 * intersection) / (b1.size + b2.size)) * 100);
}

/**
 * Extract plain text from DOCX (PK ZIP containing word/document.xml)
 * Uses native Node.js zlib.inflateRawSync without external libraries.
 */
function extractDocxText(buffer) {
  try {
    // Find local file headers starting with 'PK\x03\x04' (0x04034b50)
    let offset = 0;
    while (offset < buffer.length - 30) {
      if (
        buffer[offset] === 0x50 &&
        buffer[offset + 1] === 0x4b &&
        buffer[offset + 2] === 0x03 &&
        buffer[offset + 3] === 0x04
      ) {
        const compressionMethod = buffer.readUInt16LE(offset + 8);
        const compressedSize = buffer.readUInt32LE(offset + 18);
        const filenameLength = buffer.readUInt16LE(offset + 26);
        const extraFieldLength = buffer.readUInt16LE(offset + 28);

        const filenameStart = offset + 30;
        const filenameEnd = filenameStart + filenameLength;
        const filename = buffer.toString('utf8', filenameStart, filenameEnd);

        const dataStart = filenameEnd + extraFieldLength;
        const dataEnd = dataStart + compressedSize;

        if (filename === 'word/document.xml') {
          const compressedData = buffer.slice(dataStart, dataEnd);
          let xmlContent = '';
          if (compressionMethod === 8) {
            xmlContent = zlib.inflateRawSync(compressedData).toString('utf8');
          } else {
            xmlContent = compressedData.toString('utf8');
          }

          // Extract text from all <w:t> tags
          const textMatches = xmlContent.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
          if (textMatches) {
            return textMatches
              .map((t) => t.replace(/<[^>]+>/g, ''))
              .join(' ')
              .replace(/\s+/g, ' ');
          }
          return xmlContent.replace(/<[^>]+>/g, ' ');
        }

        offset = dataEnd;
      } else {
        offset++;
      }
    }

    // Fallback: search for XML strings in buffer
    const textSample = buffer.toString('utf8');
    const xmlMatches = textSample.match(/<w:t[^>]*>(.*?)<\/w:t>/g);
    if (xmlMatches) {
      return xmlMatches.map((t) => t.replace(/<[^>]+>/g, '')).join(' ');
    }
    return '';
  } catch (err) {
    return '';
  }
}

/**
 * Extract plain text from PDF buffer
 */
async function extractPdfText(buffer) {
  try {
    if (pdfLib) {
      if (typeof pdfLib === 'function') {
        const data = await pdfLib(buffer);
        if (data && data.text) return data.text;
      } else if (pdfLib.PDFParse) {
        const parser = new pdfLib.PDFParse({ data: buffer });
        const res = await parser.getText();
        if (typeof res === 'string') return res;
        if (res && res.text) return res.text;
      }
    }
  } catch (e) {
    // Fall through to regex extraction
  }

  // Regex string sequence fallback
  const textSample = buffer.toString('utf8');
  const matches = textSample.match(/[A-Za-z0-9\s.,@#-]{4,}/g);
  return matches ? matches.join(' ') : '';
}

/**
 * Scan document buffer for security threats, executable signatures,
 * shell scripts, macro viruses, and script injections.
 */
function scanDocumentSecurity(buffer, mimeType) {
  const threats = [];

  // 1. Check for executable headers (PE / MZ / ELF)
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) {
    threats.push('Malware signature detected: Executable binary header (MZ/PE)');
  }
  if (buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    threats.push('Malware signature detected: Linux ELF binary executable');
  }

  const rawString = buffer.toString('utf8', 0, Math.min(buffer.length, 1024 * 1024)); // Inspect first 1MB

  // 2. Check for script injections
  if (/<script[\s>]/i.test(rawString)) {
    threats.push('Script injection detected: Embedded HTML <script> tag');
  }
  if (/javascript:/i.test(rawString) && !/node\.?js|javascript/i.test(rawString)) {
    threats.push('Script injection detected: Embedded JavaScript URI protocol');
  }

  // 3. Check for PDF-specific exploit keywords
  if (mimeType === 'application/pdf') {
    if (/\/Launch[\s\/<]/i.test(rawString)) {
      threats.push('PDF Exploit vector: Suspicious /Launch action');
    }
    if (/\/EmbeddedFiles/i.test(rawString) && /\.exe|\.bat|\.cmd|\.vbs/i.test(rawString)) {
      threats.push('PDF Exploit vector: Embedded executable attachment');
    }
  }

  // 4. Check for DOCX malicious macro code
  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    if (/vbaProject\.bin/i.test(rawString) || /AutoOpen/i.test(rawString)) {
      threats.push('Macro exploit vector: Embedded VBA execution code detected');
    }
  }

  return {
    isSafe: threats.length === 0,
    threats
  };
}

/**
 * Analyze Resume Completeness, Experience, Skills, and Identity Alignment
 */
async function analyzeResume({
  fileBuffer,
  mimeType,
  originalFilename,
  applicantName,
  verifiedKycName,
  providerCategory
}) {
  // 1. Magic Bytes Validation
  let formatValid = false;
  let detectedFormat = 'unknown';

  if (
    mimeType === 'application/pdf' &&
    fileBuffer.length >= 5 &&
    fileBuffer.toString('utf8', 0, 5) === '%PDF-'
  ) {
    formatValid = true;
    detectedFormat = 'pdf';
  } else if (
    (mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      originalFilename.endsWith('.docx')) &&
    fileBuffer.length >= 4 &&
    fileBuffer[0] === 0x50 &&
    fileBuffer[1] === 0x4b &&
    fileBuffer[2] === 0x03 &&
    fileBuffer[3] === 0x04
  ) {
    formatValid = true;
    detectedFormat = 'docx';
  }

  if (!formatValid) {
    return {
      isValid: false,
      status: 'resume_rejected',
      failureReason:
        'Invalid resume format. Only authentic PDF and Microsoft Word DOCX files with valid binary signatures are permitted.'
    };
  }

  // 2. Malware & Security Scan
  const securityScan = scanDocumentSecurity(fileBuffer, mimeType);
  if (!securityScan.isSafe) {
    return {
      isValid: false,
      status: 'resume_rejected',
      malwareScanPassed: false,
      failureReason: `Security scan alert: ${securityScan.threats.join('; ')}`
    };
  }

  // 3. Text Extraction
  let extractedText = '';
  if (detectedFormat === 'pdf') {
    extractedText = await extractPdfText(fileBuffer);
  } else if (detectedFormat === 'docx') {
    extractedText = extractDocxText(fileBuffer);
  }

  const cleanText = (extractedText || '').replace(/\s+/g, ' ').trim();
  const lowerText = cleanText.toLowerCase();

  // 4. Skills Extraction
  const detectedSkills = [];
  TRADE_AND_TECH_SKILLS.forEach((skill) => {
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lowerText) && !detectedSkills.includes(skill)) {
      detectedSkills.push(skill);
    }
  });

  // 5. Experience Extraction
  let experienceYears = 0;
  const expPatterns = [
    /(\d{1,2})\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)/i,
    /(?:experience|exp)(?:\s*:)?\s*(\d{1,2})\+?\s*(?:years?|yrs?)/i,
    /(\d{4})\s*[-–—to]+\s*(?:present|current|\d{4})/gi
  ];

  for (const pat of expPatterns) {
    const match = cleanText.match(pat);
    if (match) {
      if (match[1] && !isNaN(parseInt(match[1]))) {
        experienceYears = Math.max(experienceYears, parseInt(match[1]));
      } else if (match.length >= 2) {
        // Date range calculation (e.g. 2019 - 2024 = 5 years)
        experienceYears = Math.max(experienceYears, Math.min(match.length * 2, 25));
      }
    }
  }

  // 6. Qualifications & Education
  const education = [];
  const qualPatterns = [
    { label: 'ITI Trade Certificate', regex: /\bITI\b|Industrial Training Institute/i },
    { label: 'Polytechnic Diploma', regex: /\bDiploma\b|Polytechnic/i },
    { label: 'Bachelor of Technology (B.Tech)', regex: /\bB\.?Tech\b|\bB\.?E\b|Bachelor of Engineering/i },
    { label: 'Master Electrician / Trade License', regex: /Trade License|Licensed Electrician|Certified Plumber/i },
    { label: 'Secondary School (SSLC / 10th)', regex: /\bSSLC\b|\b10th\b|High School/i },
    { label: 'Higher Secondary (HSE / 12th)', regex: /\bPlus Two\b|\b12th\b|Higher Secondary/i },
    { label: 'Vocational Certification', regex: /Vocational|Apprenticeship|National Skill Qualification/i }
  ];

  qualPatterns.forEach((q) => {
    if (q.regex.test(cleanText)) {
      education.push(q.label);
    }
  });

  // 7. Name Consistency Evaluation
  const targetName = verifiedKycName || applicantName || '';
  let nameMatchScore = 0;
  let extractedName = '';

  if (targetName) {
    // Look for target name tokens in the first 400 characters of resume
    const headerSnippet = cleanText.slice(0, 400);
    const tokens = targetName.split(/\s+/).filter((t) => t.length > 2);
    let matchedTokens = 0;
    tokens.forEach((tok) => {
      if (new RegExp(`\\b${tok}\\b`, 'i').test(headerSnippet)) {
        matchedTokens++;
      }
    });

    if (tokens.length > 0) {
      nameMatchScore = Math.round((matchedTokens / tokens.length) * 100);
      if (nameMatchScore >= 50) {
        extractedName = targetName;
      }
    }

    if (nameMatchScore < 50) {
      // Fuzzy calculate across first lines
      const firstLine = cleanText.split(/[\n\r.,]/)[0] || '';
      nameMatchScore = Math.max(nameMatchScore, calculateNameSimilarity(targetName, firstLine));
    }
  }

  // 8. Completeness Score (0 - 100)
  let completenessScore = 0;
  if (detectedSkills.length > 0) completenessScore += Math.min(detectedSkills.length * 7, 35);
  if (experienceYears > 0 || /experience|work history|employment/i.test(cleanText)) completenessScore += 25;
  if (education.length > 0 || /education|qualification|degree|certificate/i.test(cleanText)) completenessScore += 20;
  if (/[\w.-]+@[\w.-]+\.\w+/.test(cleanText)) completenessScore += 10; // email present
  if (/\b\d{10}\b|\+\d{2}\s*\d{10}/.test(cleanText)) completenessScore += 10; // phone present

  // 9. Determine Status & Recommendations
  let status = 'resume_under_review';
  let reviewNotes = 'Resume analyzed successfully. Forwarded for administrative review.';

  if (completenessScore >= 60 && nameMatchScore >= 50) {
    status = 'resume_verified';
    reviewNotes = 'Resume meets format, security, completeness, and identity alignment standards.';
  } else if (completenessScore < 30) {
    status = 'additional_info_required';
    reviewNotes =
      'Resume content appears incomplete. Please ensure your professional skills, work history, and contact info are detailed.';
  }

  return {
    isValid: true,
    detectedFormat,
    status,
    integrityPassed: true,
    malwareScanPassed: true,
    completenessScore,
    extractedName: extractedName || targetName,
    nameMatchScore,
    detectedSkills,
    experienceYears,
    education,
    reviewNotes,
    textLength: cleanText.length
  };
}

module.exports = {
  analyzeResume,
  calculateNameSimilarity,
  scanDocumentSecurity,
  extractDocxText,
  extractPdfText
};

