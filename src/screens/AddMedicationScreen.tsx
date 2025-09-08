import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  Button, 
  StyleSheet, 
  Alert, 
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { RootStackParamList, MedicationReminder } from '../types';
import { addMedication, updateMedication } from '../services/database';
import CameraComponent, { CapturedImage } from '../components/CameraComponent';
import OCRProcessor from '../components/OCRProcessor';
import ReminderScheduler from '../components/ReminderScheduler';
import { ExtractedMedicationData } from '../services/ocrService';
import notificationService from '../services/notificationService';

type AddMedicationScreenProps = StackScreenProps<RootStackParamList, 'AddMedication'>;

const AddMedicationScreen = ({ route, navigation }: AddMedicationScreenProps) => {
    const [medicationName, setMedicationName] = useState('');
    const [dosage, setDosage] = useState('');
    const [schedule, setSchedule] = useState('');
    const [capturedImage, setCapturedImage] = useState<CapturedImage | null>(null);
    const [useOCR, setUseOCR] = useState(true);
    const [ocrProcessed, setOcrProcessed] = useState(false);
    const [reminders, setReminders] = useState<MedicationReminder[]>([]);
    const [enableReminders, setEnableReminders] = useState(false);
    
    const existingMedication = route.params?.medication;
    const isEditing = !!existingMedication;

    useEffect(() => {
        if (existingMedication) {
            setMedicationName(existingMedication.name);
            setDosage(existingMedication.dosage);
            setSchedule(existingMedication.schedule);
            setReminders(existingMedication.reminders || []);
            setEnableReminders((existingMedication.reminders || []).length > 0);
            setUseOCR(false); // Disable OCR for editing
        }
    }, [existingMedication]);

    useEffect(() => {
        navigation.setOptions({
            title: isEditing ? 'Edit Medication' : 'Add Medication',
        });

        // Initialize notification service
        notificationService.initialize();
    }, [isEditing, navigation]);

    const generateReminderId = () => {
        return `reminder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    };

    const handleSubmit = async () => {
        if (!medicationName.trim() || !dosage.trim() || !schedule.trim()) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        // Validate reminders if enabled
        if (enableReminders && reminders.length === 0) {
            Alert.alert('Error', 'Please add at least one reminder or disable reminders');
            return;
        }

        try {
            // Prepare reminders with medication ID
            const finalReminders = enableReminders ? reminders.map(reminder => ({
                ...reminder,
                medicationId: existingMedication?.id || 'temp_id', // Will be updated after saving
            })) : [];

            if (isEditing && existingMedication) {
                // Update existing medication
                await updateMedication(existingMedication.id, medicationName, dosage, schedule, finalReminders);
                
                // Update notification schedules
                if (enableReminders) {
                    const medicationForNotifications = {
                        ...existingMedication,
                        name: medicationName,
                        dosage,
                        schedule,
                        reminders: finalReminders.map(r => ({ ...r, medicationId: existingMedication.id })),
                    };
                    await notificationService.scheduleMedicationReminders(medicationForNotifications);
                } else {
                    await notificationService.cancelMedicationReminders(existingMedication.id);
                }
                
                Alert.alert('Success', 'Medication updated successfully');
            } else {
                // Add new medication
                const medicationId = await addMedication(medicationName, dosage, schedule, finalReminders);
                
                // Schedule notifications for new medication
                if (enableReminders) {
                    const medicationForNotifications = {
                        id: medicationId.toString(),
                        name: medicationName,
                        dosage,
                        schedule,
                        reminders: finalReminders.map(r => ({ ...r, medicationId: medicationId.toString() })),
                    };
                    await notificationService.scheduleMedicationReminders(medicationForNotifications);
                }
                
                Alert.alert('Success', 'Medication added successfully');
            }
            navigation.goBack();
        } catch (error) {
            Alert.alert('Error', 'Failed to save medication');
        }
    };

    const handleImageCaptured = (image: CapturedImage) => {
        setCapturedImage(image);
        setOcrProcessed(false);
    };

    const handleMedicationExtracted = (data: ExtractedMedicationData) => {
        // Auto-fill the form with extracted data
        if (data.name) {
            setMedicationName(data.name);
        }
        if (data.dosage) {
            setDosage(data.dosage);
        }
        if (data.schedule) {
            setSchedule(data.schedule);
        }
        
        setOcrProcessed(true);
        
        Alert.alert(
            'Information Extracted!',
            'Medication information has been automatically filled. Please review and edit if needed.',
            [{ text: 'OK' }]
        );
    };

    const handleOCRError = (error: string) => {
        Alert.alert('OCR Error', error);
    };

    const toggleOCRMode = () => {
        setUseOCR(!useOCR);
        if (useOCR) {
            // If disabling OCR, clear captured image
            setCapturedImage(null);
            setOcrProcessed(false);
        }
    };

    const handleRemindersChange = (newReminders: MedicationReminder[]) => {
        // Update reminder IDs to ensure uniqueness
        const updatedReminders = newReminders.map(reminder => ({
            ...reminder,
            id: reminder.id || generateReminderId(),
        }));
        setReminders(updatedReminders);
    };

    const clearForm = () => {
        Alert.alert(
            'Clear Form',
            'Are you sure you want to clear all fields?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: () => {
                        setMedicationName('');
                        setDosage('');
                        setSchedule('');
                        setCapturedImage(null);
                        setOcrProcessed(false);
                        setReminders([]);
                        setEnableReminders(false);
                    },
                },
            ]
        );
    };

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
                <Text style={styles.title}>
                    {isEditing ? 'Edit Medication' : 'Add New Medication'}
                </Text>
                {!isEditing && (
                    <View style={styles.ocrToggle}>
                        <Text style={styles.toggleLabel}>Use Camera & OCR</Text>
                        <Switch
                            value={useOCR}
                            onValueChange={toggleOCRMode}
                            trackColor={{ false: '#e9ecef', true: '#007AFF' }}
                            thumbColor={useOCR ? '#ffffff' : '#ffffff'}
                        />
                    </View>
                )}
            </View>

            {/* OCR Section */}
            {useOCR && !isEditing && (
                <View style={styles.ocrSection}>
                    <Text style={styles.sectionTitle}>📸 Prescription Scanning</Text>
                    
                    <CameraComponent
                        onImageCaptured={handleImageCaptured}
                        onError={handleOCRError}
                    />
                    
                    {capturedImage && (
                        <OCRProcessor
                            image={capturedImage}
                            onMedicationExtracted={handleMedicationExtracted}
                            onError={handleOCRError}
                        />
                    )}
                </View>
            )}

            {/* Manual Entry Section */}
            <View style={styles.formSection}>
                <Text style={styles.sectionTitle}>
                    {useOCR && !isEditing ? '✏️ Review & Edit Information' : '✏️ Medication Information'}
                </Text>
                
                <Text style={styles.label}>Medication Name *</Text>
                <TextInput
                    style={[styles.input, ocrProcessed && styles.autoFilledInput]}
                    placeholder="Enter medication name"
                    value={medicationName}
                    onChangeText={setMedicationName}
                />
                
                <Text style={styles.label}>Dosage *</Text>
                <TextInput
                    style={[styles.input, ocrProcessed && styles.autoFilledInput]}
                    placeholder="e.g., 100mg, 2 tablets"
                    value={dosage}
                    onChangeText={setDosage}
                />
                
                <Text style={styles.label}>Schedule *</Text>
                <TextInput
                    style={[styles.input, ocrProcessed && styles.autoFilledInput]}
                    placeholder="e.g., Daily, Twice a day, Every 8 hours"
                    value={schedule}
                    onChangeText={setSchedule}
                />

                {ocrProcessed && (
                    <View style={styles.ocrNotice}>
                        <Text style={styles.ocrNoticeText}>
                            ✨ Information auto-filled from prescription image
                        </Text>
                    </View>
                )}
            </View>

            {/* Reminders Section */}
            <View style={styles.remindersSection}>
                <View style={styles.remindersHeader}>
                    <Text style={styles.sectionTitle}>🔔 Smart Reminders</Text>
                    <Switch
                        value={enableReminders}
                        onValueChange={setEnableReminders}
                        trackColor={{ false: '#e9ecef', true: '#007AFF' }}
                        thumbColor={enableReminders ? '#ffffff' : '#ffffff'}
                    />
                </View>
                
                {enableReminders && (
                    <ReminderScheduler
                        reminders={reminders}
                        onRemindersChange={handleRemindersChange}
                    />
                )}
                
                {!enableReminders && (
                    <View style={styles.remindersDisabled}>
                        <Text style={styles.disabledText}>
                            Enable reminders to get notified when it's time to take your medication
                        </Text>
                    </View>
                )}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
                {!isEditing && (
                    <TouchableOpacity
                        style={styles.clearButton}
                        onPress={clearForm}
                    >
                        <Text style={styles.clearButtonText}>Clear Form</Text>
                    </TouchableOpacity>
                )}
                
                <TouchableOpacity
                    style={[styles.submitButton, { flex: isEditing ? 1 : 2 }]}
                    onPress={handleSubmit}
                >
                    <Text style={styles.submitButtonText}>
                        {isEditing ? 'Update Medication' : 'Add Medication'}
                    </Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        backgroundColor: '#ffffff',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 15,
        color: '#333',
    },
    ocrToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    toggleLabel: {
        fontSize: 16,
        fontWeight: '500',
        marginRight: 10,
        color: '#333',
    },
    ocrSection: {
        backgroundColor: '#ffffff',
        margin: 15,
        borderRadius: 12,
        padding: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    formSection: {
        backgroundColor: '#ffffff',
        margin: 15,
        borderRadius: 12,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 15,
        color: '#333',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 15,
        color: '#333',
    },
    input: {
        height: 50,
        borderColor: '#dee2e6',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        fontSize: 16,
        backgroundColor: '#ffffff',
    },
    autoFilledInput: {
        borderColor: '#28a745',
        backgroundColor: '#f8fff9',
    },
    ocrNotice: {
        backgroundColor: '#e7f3ff',
        padding: 12,
        borderRadius: 8,
        marginTop: 15,
        borderLeftWidth: 4,
        borderLeftColor: '#007AFF',
    },
    ocrNoticeText: {
        fontSize: 14,
        color: '#0066cc',
        fontWeight: '500',
    },
    actionButtons: {
        flexDirection: 'row',
        margin: 15,
        marginBottom: 30,
    },
    clearButton: {
        backgroundColor: '#6c757d',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 10,
        flex: 1,
        marginRight: 10,
        alignItems: 'center',
    },
    clearButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    submitButton: {
        backgroundColor: '#007AFF',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 10,
        alignItems: 'center',
    },
    submitButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    remindersSection: {
        backgroundColor: '#ffffff',
        margin: 15,
        borderRadius: 12,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    remindersHeader: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 15,
        color: '#333',
    },
    remindersDisabled: {
        backgroundColor: '#f8f9fa',
        opacity: 0.6,
    },
    disabledText: {
        color: '#6c757d',
        fontSize: 16,
        textAlign: 'center',
        marginTop: 20,
        fontStyle: 'italic',
    },
});

export default AddMedicationScreen;