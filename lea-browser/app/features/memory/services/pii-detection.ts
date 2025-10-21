/**
 * PII Detection Service
 * Detects Personally Identifiable Information in text content
 * Used to prevent storing sensitive data in memories
 */

export interface PIIDetectionResult {
  hasPII: boolean;
  detected: string[];
  sanitizedText: string;
  confidence: number;
}

export interface PIIPattern {
  name: string;
  pattern: RegExp;
  severity: 'high' | 'medium' | 'low';
  description: string;
}

// Enhanced PII patterns with better coverage
const PII_PATTERNS: PIIPattern[] = [
  {
    name: 'email',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    severity: 'high',
    description: 'Email addresses'
  },
  {
    name: 'phone',
    pattern: /\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b/g,
    severity: 'high',
    description: 'Phone numbers'
  },
  {
    name: 'ssn',
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    severity: 'high',
    description: 'Social Security Numbers'
  },
  {
    name: 'creditCard',
    pattern: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
    severity: 'high',
    description: 'Credit card numbers'
  },
  {
    name: 'ipAddress',
    pattern: /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g,
    severity: 'medium',
    description: 'IP addresses'
  },
  {
    name: 'apiKey',
    pattern: /\b(sk-|AIza|AKIA|ya29)[A-Za-z0-9_-]{20,}\b/g,
    severity: 'high',
    description: 'API keys and tokens'
  },
  {
    name: 'password',
    pattern: /\b(password|passwd|pwd)\s*[:=]\s*[^\s]{8,}\b/gi,
    severity: 'high',
    description: 'Password fields'
  },
  {
    name: 'streetAddress',
    pattern: /\b\d+\s+[A-Za-z0-9\s,.-]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Way|Place|Pl)\b/gi,
    severity: 'medium',
    description: 'Street addresses'
  },
  {
    name: 'zipCode',
    pattern: /\b\d{5}(?:-\d{4})?\b/g,
    severity: 'low',
    description: 'ZIP codes'
  },
  {
    name: 'dateOfBirth',
    pattern: /\b(?:born|birth|dob|date of birth)[\s:]*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/gi,
    severity: 'high',
    description: 'Date of birth references'
  },
  {
    name: 'driverLicense',
    pattern: /\b[A-Z]{1,2}\d{6,8}\b/g,
    severity: 'high',
    description: 'Driver license numbers'
  },
  {
    name: 'passport',
    pattern: /\b[A-Z]{1,2}\d{6,9}\b/g,
    severity: 'high',
    description: 'Passport numbers'
  }
];

/**
 * Detect PII in text content
 */
export function detectPII(text: string): PIIDetectionResult {
  const detected: string[] = [];
  let sanitizedText = text;
  let confidence = 0;
  
  for (const pattern of PII_PATTERNS) {
    const matches = text.match(pattern.pattern);
    if (matches && matches.length > 0) {
      detected.push(pattern.name);
      
      // Calculate confidence based on severity and number of matches
      const severityWeight = pattern.severity === 'high' ? 1.0 : 
                           pattern.severity === 'medium' ? 0.7 : 0.4;
      confidence += severityWeight * Math.min(matches.length, 3) / 3;
      
      // Sanitize the text by replacing PII with placeholders
      sanitizedText = sanitizedText.replace(pattern.pattern, (_match) => {
        switch (pattern.name) {
          case 'email':
            return '[EMAIL_REDACTED]';
          case 'phone':
            return '[PHONE_REDACTED]';
          case 'ssn':
            return '[SSN_REDACTED]';
          case 'creditCard':
            return '[CARD_REDACTED]';
          case 'apiKey':
            return '[API_KEY_REDACTED]';
          case 'password':
            return '[PASSWORD_REDACTED]';
          case 'streetAddress':
            return '[ADDRESS_REDACTED]';
          case 'dateOfBirth':
            return '[DOB_REDACTED]';
          default:
            return `[${pattern.name.toUpperCase()}_REDACTED]`;
        }
      });
    }
  }
  
  return {
    hasPII: detected.length > 0,
    detected,
    sanitizedText,
    confidence: Math.min(confidence, 1.0)
  };
}

/**
 * Check if text contains high-severity PII
 */
export function hasHighSeverityPII(text: string): boolean {
  const highSeverityPatterns = PII_PATTERNS.filter(p => p.severity === 'high');
  
  for (const pattern of highSeverityPatterns) {
    if (pattern.pattern.test(text)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Get PII detection statistics
 */
export function getPIIDetectionStats(): {
  totalPatterns: number;
  highSeverityCount: number;
  mediumSeverityCount: number;
  lowSeverityCount: number;
} {
  return {
    totalPatterns: PII_PATTERNS.length,
    highSeverityCount: PII_PATTERNS.filter(p => p.severity === 'high').length,
    mediumSeverityCount: PII_PATTERNS.filter(p => p.severity === 'medium').length,
    lowSeverityCount: PII_PATTERNS.filter(p => p.severity === 'low').length
  };
}

/**
 * Test PII detection with sample data
 */
export function testPIIDetection(): void {
  const testCases = [
    'My email is john.doe@example.com and my phone is (555) 123-4567',
    'The API key is sk-1234567890abcdef1234567890abcdef12345678',
    'I was born on 01/15/1990 and my SSN is 123-45-6789',
    'My address is 123 Main Street, Anytown, NY 12345',
    'No sensitive information here',
    'Password: mySecretPassword123'
  ];
  
  console.log('PII Detection Test Results:');
  console.log('========================');
  
  testCases.forEach((testCase, index) => {
    const result = detectPII(testCase);
    console.log(`\nTest ${index + 1}:`);
    console.log(`Original: ${testCase}`);
    console.log(`Has PII: ${result.hasPII}`);
    console.log(`Detected: ${result.detected.join(', ') || 'None'}`);
    console.log(`Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    console.log(`Sanitized: ${result.sanitizedText}`);
  });
}
