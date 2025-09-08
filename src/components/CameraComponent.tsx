import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { launchImageLibrary, launchCamera, ImagePickerResponse, MediaType } from 'react-native-image-picker';

export interface CapturedImage {
  uri: string;
  fileName?: string;
  fileSize?: number;
  type?: string;
}

interface CameraComponentProps {
  onImageCaptured: (image: CapturedImage) => void;
  onError?: (error: string) => void;
  style?: any;
}

const CameraComponent: React.FC<CameraComponentProps> = ({
  onImageCaptured,
  onError,
  style,
}) => {
  const [capturedImage, setCapturedImage] = useState<CapturedImage | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleImagePicker = () => {
    const options = {
      title: 'Select Prescription Image',
      mediaType: 'photo' as MediaType,
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
    };

    Alert.alert(
      'Select Image',
      'Choose how you want to add your prescription image',
      [
        {
          text: 'Camera',
          onPress: () => openCamera(options),
        },
        {
          text: 'Gallery',
          onPress: () => openGallery(options),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const openCamera = (options: any) => {
    setIsLoading(true);
    
    launchCamera(options, (response: ImagePickerResponse) => {
      setIsLoading(false);
      handleImageResponse(response);
    });
  };

  const openGallery = (options: any) => {
    setIsLoading(true);
    
    launchImageLibrary(options, (response: ImagePickerResponse) => {
      setIsLoading(false);
      handleImageResponse(response);
    });
  };

  const handleImageResponse = (response: ImagePickerResponse) => {
    if (response.didCancel) {
      return;
    }

    if (response.errorMessage) {
      const errorMsg = `Image picker error: ${response.errorMessage}`;
      onError?.(errorMsg);
      Alert.alert('Error', errorMsg);
      return;
    }

    if (response.assets && response.assets[0]) {
      const asset = response.assets[0];
      
      if (!asset.uri) {
        const errorMsg = 'No image URI found';
        onError?.(errorMsg);
        Alert.alert('Error', errorMsg);
        return;
      }

      const capturedImageData: CapturedImage = {
        uri: asset.uri,
        fileName: asset.fileName,
        fileSize: asset.fileSize,
        type: asset.type,
      };

      setCapturedImage(capturedImageData);
      onImageCaptured(capturedImageData);
    }
  };

  const clearImage = () => {
    setCapturedImage(null);
  };

  return (
    <View style={[styles.container, style]}>
      {!capturedImage ? (
        <TouchableOpacity
          style={styles.captureButton}
          onPress={handleImagePicker}
          disabled={isLoading}
        >
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Opening camera...</Text>
            </View>
          ) : (
            <View style={styles.buttonContent}>
              <Text style={styles.cameraIcon}>📷</Text>
              <Text style={styles.buttonText}>Capture Prescription</Text>
              <Text style={styles.buttonSubtext}>
                Take a photo or select from gallery
              </Text>
            </View>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.imageContainer}>
          <Image source={{ uri: capturedImage.uri }} style={styles.previewImage} />
          <View style={styles.imageActions}>
            <TouchableOpacity
              style={styles.retakeButton}
              onPress={handleImagePicker}
            >
              <Text style={styles.retakeButtonText}>📷 Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearImage}
            >
              <Text style={styles.clearButtonText}>✕ Clear</Text>
            </TouchableOpacity>
          </View>
          {capturedImage.fileName && (
            <Text style={styles.imageInfo}>
              {capturedImage.fileName}
              {capturedImage.fileSize && 
                ` (${Math.round(capturedImage.fileSize / 1024)}KB)`
              }
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 20,
  },
  captureButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  buttonContent: {
    alignItems: 'center',
  },
  cameraIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 8,
  },
  buttonSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  imageContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 15,
    resizeMode: 'cover',
  },
  imageActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  retakeButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    flex: 1,
    marginRight: 10,
  },
  retakeButtonText: {
    color: 'white',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 16,
  },
  clearButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    flex: 1,
    marginLeft: 10,
  },
  clearButtonText: {
    color: 'white',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 16,
  },
  imageInfo: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
});

export default CameraComponent;
