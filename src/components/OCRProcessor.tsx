import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import ocrService, { ExtractedMedicationData } from '../services/ocrService';
import { CapturedImage } from './CameraComponent';

interface OCRProcessorProps {
  image: CapturedImage;
  onMedicationExtracted: (data: ExtractedMedicationData) => void;
  onError?: (error: string) => void;
  style?: any;
}

const OCRProcessor: React.FC<OCRProcessorProps> = ({
  image,
  onMedicationExtracted,
  onError,
  style,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const [medicationData, setMedicationData] = useState<ExtractedMedicationData | null>(null);
  const [confidence, setConfidence] = useState<'high' | 'medium' | 'low' | null>(null);
  const [hasProcessed, setHasProcessed] = useState(false);

  const processImage = async () => {
    if (!image.uri) {
      onError?.('No image to process');
      return;
    }

    setIsProcessing(true);
    setHasProcessed(false);

    try {
      // Extract text from image
      const ocrResult = await ocrService.extractTextFromImage(image.uri);
      setExtractedText(ocrResult.text);

      // Parse medication data from extracted text
      const medicationInfo = ocrService.parseMedicationData(ocrResult.text);
      setMedicationData(medicationInfo);

      // Validate the extracted data
      const validation = ocrService.validateExtractedData(medicationInfo);
      setConfidence(validation.confidence);

      if (!validation.isValid) {
        Alert.alert(
          'Incomplete Information',
          `Could not extract all required information. Missing: ${validation.missingFields.join(', ')}`,
          [
            {
              text: 'Try Again',
              onPress: () => processImage(),
            },
            {
              text: 'Continue Anyway',
              onPress: () => onMedicationExtracted(medicationInfo),
            },
          ]
        );
      } else {
        onMedicationExtracted(medicationInfo);
      }

      setHasProcessed(true);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to process image';
      onError?.(errorMessage);
      Alert.alert('OCR Error', errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const getConfidenceColor = () => {
    switch (confidence) {
      case 'high': return '#28a745';
      case 'medium': return '#ffc107';
      case 'low': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getConfidenceText = () => {
    switch (confidence) {
      case 'high': return 'High Confidence ✓';
      case 'medium': return 'Medium Confidence ⚠';
      case 'low': return 'Low Confidence ⚠';
      default: return 'Not processed';
    }
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>📄 Text Recognition</Text>
      
      {!hasProcessed ? (
        <TouchableOpacity
          style={[styles.processButton, isProcessing && styles.processingButton]}
          onPress={processImage}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <View style={styles.processingContent}>
              <ActivityIndicator size="small" color="white" />
              <Text style={styles.processingText}>Processing image...</Text>
            </View>
          ) : (
            <Text style={styles.processButtonText}>🔍 Extract Medication Info</Text>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.resultsContainer}>
          {/* Confidence indicator */}
          <View style={styles.confidenceContainer}>
            <Text style={[styles.confidenceText, { color: getConfidenceColor() }]}>
              {getConfidenceText()}
            </Text>
          </View>

          {/* Extracted medication data */}
          {medicationData && (
            <View style={styles.medicationDataContainer}>
              <Text style={styles.sectionTitle}>Extracted Information:</Text>
              
              {medicationData.name && (
                <View style={styles.dataRow}>
                  <Text style={styles.dataLabel}>Medication:</Text>
                  <Text style={styles.dataValue}>{medicationData.name}</Text>
                </View>
              )}
              
              {medicationData.dosage && (
                <View style={styles.dataRow}>
                  <Text style={styles.dataLabel}>Dosage:</Text>
                  <Text style={styles.dataValue}>{medicationData.dosage}</Text>
                </View>
              )}
              
              {medicationData.schedule && (
                <View style={styles.dataRow}>
                  <Text style={styles.dataLabel}>Schedule:</Text>
                  <Text style={styles.dataValue}>{medicationData.schedule}</Text>
                </View>
              )}
              
              {medicationData.quantity && (
                <View style={styles.dataRow}>
                  <Text style={styles.dataLabel}>Quantity:</Text>
                  <Text style={styles.dataValue}>{medicationData.quantity}</Text>
                </View>
              )}
              
              {medicationData.prescriber && (
                <View style={styles.dataRow}>
                  <Text style={styles.dataLabel}>Prescriber:</Text>
                  <Text style={styles.dataValue}>{medicationData.prescriber}</Text>
                </View>
              )}
            </View>
          )}

          {/* Extracted text preview */}
          {extractedText && (
            <View style={styles.textPreviewContainer}>
              <Text style={styles.sectionTitle}>Extracted Text:</Text>
              <ScrollView style={styles.textPreview} nestedScrollEnabled>
                <Text style={styles.extractedText}>
                  {extractedText.length > 200 
                    ? `${extractedText.substring(0, 200)}...` 
                    : extractedText
                  }
                </Text>
              </ScrollView>
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={processImage}
            >
              <Text style={styles.retryButtonText}>🔄 Retry</Text>
            </TouchableOpacity>
            
            {medicationData && (
              <TouchableOpacity
                style={styles.useDataButton}
                onPress={() => onMedicationExtracted(medicationData)}
              >
                <Text style={styles.useDataButtonText}>✓ Use This Data</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 20,
    marginVertical: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    textAlign: 'center',
    color: '#333',
  },
  processButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  processingButton: {
    backgroundColor: '#6c757d',
  },
  processButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  processingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  processingText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  resultsContainer: {
    marginTop: 10,
  },
  confidenceContainer: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 10,
    backgroundColor: 'white',
    borderRadius: 8,
  },
  confidenceText: {
    fontSize: 16,
    fontWeight: '600',
  },
  medicationDataContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  dataRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  dataLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    width: 80,
    marginRight: 10,
  },
  dataValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
    fontWeight: '500',
  },
  textPreviewContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
  },
  textPreview: {
    maxHeight: 100,
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    padding: 10,
  },
  extractedText: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: '#6c757d',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 1,
    marginRight: 10,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  useDataButton: {
    backgroundColor: '#28a745',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 2,
    marginLeft: 10,
  },
  useDataButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default OCRProcessor;
