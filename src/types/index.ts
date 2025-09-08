export interface Medication {
    id: string;
    name: string;
    dosage: string;
    schedule: string;
    prescriptionImage?: string;
    reminders?: MedicationReminder[];
    createdAt?: string;
    updatedAt?: string;
}

export interface MedicationReminder {
    id: string;
    medicationId: string;
    time: string; // HH:mm format
    days: number[]; // 0-6 (Sunday to Saturday)
    isActive: boolean;
    lastTriggered?: string;
    notificationId?: string;
}

export interface NotificationSchedule {
    frequency: 'once' | 'daily' | 'weekly' | 'custom';
    times: string[]; // Array of HH:mm times
    days?: number[]; // For weekly/custom schedules
    startDate?: string;
    endDate?: string;
}

export interface User {
    id: string;
    name: string;
    email: string;
}

// Navigation types
export type RootStackParamList = {
    Home: undefined;
    AddMedication: { medication?: Medication };
    MedicationDetail: { medication: Medication };
    ReminderSettings: { medication: Medication };
};

export interface MedicationItemProps {
    name: string;
    dosage: string;
    schedule: string;
    onPress: () => void;
    hasActiveReminders?: boolean;
    nextReminderTime?: string;
}