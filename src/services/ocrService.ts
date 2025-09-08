import TextRecognition from '@react-native-ml-kit/text-recognition';

export interface OCRResult {
  text: string;
  confidence: number;
  blocks: Array<{
    text: string;
    frame?: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
}

export interface ExtractedMedicationData {
  name?: string;
  dosage?: string;
  schedule?: string;
  quantity?: string;
  prescriber?: string;
  instructions?: string;
}

/**
 * OCR Service for extracting text from prescription images
 */
class OCRService {
  /**
   * Extract text from image using ML Kit
   */
  async extractTextFromImage(imagePath: string): Promise<OCRResult> {
    try {
      const result = await TextRecognition.recognize(imagePath);
      
      return {
        text: result.text,
        confidence: this.calculateOverallConfidence(result.blocks),
        blocks: result.blocks.map(block => ({
          text: block.text,
          frame: block.frame ? {
            x: block.frame.left || 0,
            y: block.frame.top || 0,
            width: block.frame.width || 0,
            height: block.frame.height || 0,
          } : undefined,
        })),
      };
    } catch (error) {
      console.error('OCR Error:', error);
      throw new Error('Failed to extract text from image');
    }
  }

  /**
   * Parse extracted text to find medication information
   */
  parseMedicationData(ocrText: string): ExtractedMedicationData {
    const lines = ocrText.split('\n').map(line => line.trim()).filter(Boolean);
    const extractedData: ExtractedMedicationData = {};

    try {
      // Extract medication name (usually in first few lines)
      extractedData.name = this.extractMedicationName(lines);
      
      // Extract dosage information
      extractedData.dosage = this.extractDosage(ocrText);
      
      // Extract schedule/frequency
      extractedData.schedule = this.extractSchedule(ocrText);
      
      // Extract quantity
      extractedData.quantity = this.extractQuantity(ocrText);
      
      // Extract prescriber information
      extractedData.prescriber = this.extractPrescriber(lines);
      
      // Extract instructions
      extractedData.instructions = this.extractInstructions(ocrText);

    } catch (error) {
      console.warn('Error parsing medication data:', error);
    }

    return extractedData;
  }

  /**
   * Extract medication name from text lines
   */
  private extractMedicationName(lines: string[]): string | undefined {
    const medicationPatterns = [
      /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*$/,  // Capitalized words
      /\b[A-Z][a-z]+(?:ine|ol|an|ic|um|in)\b/,   // Common drug endings
    ];

    for (const line of lines.slice(0, 5)) { // Check first 5 lines
      for (const pattern of medicationPatterns) {
        const match = line.match(pattern);
        if (match && line.length > 3 && line.length < 30) {
          return match[0].trim();
        }
      }
    }

    return undefined;
  }

  /**
   * Extract dosage information
   */
  private extractDosage(text: string): string | undefined {
    const dosagePatterns = [
      /(\d+(?:\.\d+)?)\s*(mg|g|ml|mcg|units?)\b/i,
      /(\d+(?:\.\d+)?)\s*(milligrams?|grams?|milliliters?|micrograms?)/i,
      /(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(mg|g|ml|mcg)/i,
    ];

    for (const pattern of dosagePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0].trim();
      }
    }

    return undefined;
  }

  /**
   * Extract schedule/frequency information
   */
  private extractSchedule(text: string): string | undefined {
    const schedulePatterns = [
      /\b(once|twice|three times?|four times?)\s+(daily|a day|per day)\b/i,
      /\b(every\s+\d+\s+hours?)\b/i,
      /\b(morning|afternoon|evening|night|bedtime)\b/i,
      /\b(daily|weekly|monthly)\b/i,
      /\b(\d+)\s*times?\s*(daily|a day|per day)\b/i,
    ];

    for (const pattern of schedulePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0].trim();
      }
    }

    return undefined;
  }

  /**
   * Extract quantity information
   */
  private extractQuantity(text: string): string | undefined {
    const quantityPatterns = [
      /\b(qty|quantity|count):\s*(\d+)\b/i,
      /\b(\d+)\s*(tablets?|pills?|capsules?|doses?)\b/i,
      /\b#(\d+)\b/,
    ];

    for (const pattern of quantityPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[2] || match[1];
      }
    }

    return undefined;
  }

  /**
   * Extract prescriber information
   */
  private extractPrescriber(lines: string[]): string | undefined {
    const prescriberPatterns = [
      /Dr\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/,
      /\b[A-Z][a-z]+,\s*MD\b/,
      /\b[A-Z][a-z]+\s+[A-Z][a-z]+,?\s*M\.?D\.?\b/,
    ];

    for (const line of lines) {
      for (const pattern of prescriberPatterns) {
        const match = line.match(pattern);
        if (match) {
          return match[0].trim();
        }
      }
    }

    return undefined;
  }

  /**
   * Extract instructions
   */
  private extractInstructions(text: string): string | undefined {
    const instructionPatterns = [
      /\b(take|use)\s+[^.]+/i,
      /\b(with|without)\s+food\b/i,
      /\b(before|after)\s+meals?\b/i,
    ];

    for (const pattern of instructionPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0].trim();
      }
    }

    return undefined;
  }

  /**
   * Calculate overall confidence from blocks
   */
  private calculateOverallConfidence(blocks: any[]): number {
    if (!blocks || blocks.length === 0) return 0;
    
    const totalConfidence = blocks.reduce((sum, block) => {
      return sum + (block.confidence || 0);
    }, 0);
    
    return Math.round((totalConfidence / blocks.length) * 100) / 100;
  }

  /**
   * Validate extracted medication data
   */
  validateExtractedData(data: ExtractedMedicationData): {
    isValid: boolean;
    confidence: 'high' | 'medium' | 'low';
    missingFields: string[];
  } {
    const requiredFields = ['name', 'dosage'];
    const optionalFields = ['schedule', 'quantity'];
    
    const missingFields = requiredFields.filter(field => !data[field as keyof ExtractedMedicationData]);
    const presentOptionalFields = optionalFields.filter(field => data[field as keyof ExtractedMedicationData]);
    
    let confidence: 'high' | 'medium' | 'low';
    
    if (missingFields.length === 0 && presentOptionalFields.length >= 1) {
      confidence = 'high';
    } else if (missingFields.length === 0) {
      confidence = 'medium';
    } else {
      confidence = 'low';
    }

    return {
      isValid: missingFields.length === 0,
      confidence,
      missingFields,
    };
  }
}

export default new OCRService();
