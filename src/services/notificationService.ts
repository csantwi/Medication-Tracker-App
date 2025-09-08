import PushNotification, { 
  Importance, 
  PushNotificationObject,
  ReceivedNotification,
  PushNotificationPermissions
} from 'react-native-push-notification';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MedicationReminder, Medication } from '../types';

export interface ScheduledNotification {
  id: string;
  medicationId: string;
  medicationName: string;
  time: string;
  days: number[];
  isActive: boolean;
}

interface NotificationToken {
  os: string;
  token: string;
}

class NotificationService {
  private isInitialized = false;

  /**
   * Initialize the notification service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    return new Promise((resolve) => {
      PushNotification.configure({
        onRegister: (token: NotificationToken) => {
          console.log('Notification token:', token);
        },
        onNotification: (notification: Omit<ReceivedNotification, "userInfo">) => {
          console.log('Notification received:', notification);
          this.handleNotificationReceived(notification);
        },
        onAction: (notification: ReceivedNotification) => {
          console.log('Notification action:', notification);
        },
        onRegistrationError: (err: Error) => {
          console.error('Notification registration error:', err);
        },
        permissions: {
          alert: true,
          badge: true,
          sound: true,
        },
        popInitialNotification: true,
        requestPermissions: true,
      });

      // Create notification channel for Android
      PushNotification.createChannel(
        {
          channelId: 'medication-reminders',
          channelName: 'Medication Reminders',
          channelDescription: 'Notifications for medication reminders',
          importance: Importance.HIGH,
          vibrate: true,
        },
        (created: boolean) => {
          console.log(`Notification channel created: ${created}`);
        }
      );

      this.isInitialized = true;
      resolve();
    });
  }

  /**
   * Schedule medication reminders
   */
  async scheduleMedicationReminders(medication: Medication): Promise<void> {
    if (!medication.reminders || medication.reminders.length === 0) {
      return;
    }

    // Cancel existing notifications for this medication
    await this.cancelMedicationReminders(medication.id);

    // Schedule new notifications
    for (const reminder of medication.reminders) {
      if (reminder.isActive) {
        await this.scheduleReminder(medication, reminder);
      }
    }

    // Store scheduled notifications
    await this.storeScheduledNotifications(medication);
  }

  /**
   * Schedule a single reminder
   */
  private async scheduleReminder(
    medication: Medication,
    reminder: MedicationReminder
  ): Promise<void> {
    const notificationId = `med_${medication.id}_${reminder.id}`;
    
    // Parse time
    const [hours, minutes] = reminder.time.split(':').map(Number);
    
    // Schedule for each specified day
    reminder.days.forEach((day, index) => {
      const specificNotificationId = `${notificationId}_${day}`;
      
      // Calculate next occurrence for this day
      const nextDate = this.getNextOccurrence(day, hours, minutes);
      
      PushNotification.localNotificationSchedule({
        id: specificNotificationId,
        channelId: 'medication-reminders',
        title: '💊 Medication Reminder',
        message: `Time to take your ${medication.name} (${medication.dosage})`,
        date: nextDate,
        repeatType: 'week', // Repeat weekly
        actions: ['Take Now', 'Snooze', 'Skip'],
        userInfo: {
          medicationId: medication.id,
          reminderId: reminder.id,
          medicationName: medication.name,
          dosage: medication.dosage,
          type: 'medication-reminder',
        },
        soundName: 'default',
        vibrate: true,
        vibration: 300,
        playSound: true,
        number: 1,
        priority: 'high',
        importance: 'high',
      });
    });
  }

  /**
   * Calculate next occurrence of a reminder
   */
  private getNextOccurrence(dayOfWeek: number, hours: number, minutes: number): Date {
    const now = new Date();
    const nextDate = new Date();
    
    // Set the time
    nextDate.setHours(hours, minutes, 0, 0);
    
    // Calculate days until target day
    const currentDay = now.getDay();
    let daysUntilTarget = dayOfWeek - currentDay;
    
    // If it's today but time has passed, schedule for next week
    if (daysUntilTarget === 0 && now > nextDate) {
      daysUntilTarget = 7;
    } else if (daysUntilTarget < 0) {
      daysUntilTarget += 7;
    }
    
    nextDate.setDate(now.getDate() + daysUntilTarget);
    
    return nextDate;
  }

  /**
   * Cancel all reminders for a medication
   */
  async cancelMedicationReminders(medicationId: string): Promise<void> {
    try {
      // Get all scheduled notifications
      const stored = await AsyncStorage.getItem('scheduledNotifications');
      const notifications: ScheduledNotification[] = stored ? JSON.parse(stored) : [];
      
      // Find notifications for this medication
      const medicationNotifications = notifications.filter(
        (n) => n.medicationId === medicationId
      );
      
      // Cancel each notification
      medicationNotifications.forEach((notification) => {
        // Cancel for each day
        notification.days.forEach((day) => {
          const notificationId = `med_${medicationId}_${notification.id}_${day}`;
          PushNotification.cancelLocalNotification(notificationId);
        });
      });
      
      // Remove from stored notifications
      const updatedNotifications = notifications.filter(
        (n) => n.medicationId !== medicationId
      );
      await AsyncStorage.setItem(
        'scheduledNotifications',
        JSON.stringify(updatedNotifications)
      );
      
      console.log(`Cancelled reminders for medication: ${medicationId}`);
    } catch (error) {
      console.error('Error cancelling medication reminders:', error);
    }
  }

  /**
   * Store scheduled notifications in AsyncStorage
   */
  private async storeScheduledNotifications(medication: Medication): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('scheduledNotifications');
      const notifications: ScheduledNotification[] = stored ? JSON.parse(stored) : [];
      
      // Remove existing notifications for this medication
      const filteredNotifications = notifications.filter(
        (n) => n.medicationId !== medication.id
      );
      
      // Add new notifications
      if (medication.reminders) {
        medication.reminders.forEach((reminder) => {
          if (reminder.isActive) {
            filteredNotifications.push({
              id: reminder.id,
              medicationId: medication.id,
              medicationName: medication.name,
              time: reminder.time,
              days: reminder.days,
              isActive: reminder.isActive,
            });
          }
        });
      }
      
      await AsyncStorage.setItem(
        'scheduledNotifications',
        JSON.stringify(filteredNotifications)
      );
    } catch (error) {
      console.error('Error storing scheduled notifications:', error);
    }
  }

  /**
   * Get upcoming reminders for today and tomorrow
   */
  async getUpcomingReminders(limit: number = 5): Promise<Array<{
    medicationName: string;
    time: string;
    isToday: boolean;
    medicationId: string;
  }>> {
    try {
      const stored = await AsyncStorage.getItem('scheduledNotifications');
      const notifications: ScheduledNotification[] = stored ? JSON.parse(stored) : [];
      
      const now = new Date();
      const today = now.getDay();
      const tomorrow = (today + 1) % 7;
      
      const upcoming: Array<{
        medicationName: string;
        time: string;
        isToday: boolean;
        medicationId: string;
        sortTime: number;
      }> = [];
      
      notifications.forEach((notification) => {
        if (!notification.isActive) return;
        
        // Check if reminder is for today
        if (notification.days.includes(today)) {
          const [hours, minutes] = notification.time.split(':').map(Number);
          const reminderTime = new Date();
          reminderTime.setHours(hours, minutes, 0, 0);
          
          // Only show future reminders for today
          if (reminderTime > now) {
            upcoming.push({
              medicationName: notification.medicationName,
              time: notification.time,
              isToday: true,
              medicationId: notification.medicationId,
              sortTime: hours * 60 + minutes,
            });
          }
        }
        
        // Check if reminder is for tomorrow
        if (notification.days.includes(tomorrow)) {
          const [hours, minutes] = notification.time.split(':').map(Number);
          upcoming.push({
            medicationName: notification.medicationName,
            time: notification.time,
            isToday: false,
            medicationId: notification.medicationId,
            sortTime: (hours * 60 + minutes) + (24 * 60), // Add 24 hours for sorting
          });
        }
      });
      
      // Sort by time and return limited results
      return upcoming
        .sort((a, b) => a.sortTime - b.sortTime)
        .slice(0, limit)
        .map(({ sortTime, ...item }) => item);
        
    } catch (error) {
      console.error('Error getting upcoming reminders:', error);
      return [];
    }
  }

  /**
   * Handle notification received
   */
  private handleNotificationReceived(notification: any): void {
    if (notification.userInfo?.type === 'medication-reminder') {
      console.log('Medication reminder received:', notification.userInfo);
      // Here you could track medication adherence, log the reminder, etc.
    }
  }

  /**
   * Test notification (for development/testing)
   */
  async sendTestNotification(): Promise<void> {
    PushNotification.localNotification({
      channelId: 'medication-reminders',
      title: '💊 Test Reminder',
      message: 'This is a test medication reminder',
      playSound: true,
      soundName: 'default',
      vibrate: true,
    });
  }

  /**
   * Request notification permissions
   */
  async requestPermissions(): Promise<boolean> {
    return new Promise((resolve) => {
      PushNotification.checkPermissions((permissions: PushNotificationPermissions) => {
        const hasPermissions = permissions.alert && permissions.badge && permissions.sound;
        if (hasPermissions) {
          resolve(true);
        } else {
          PushNotification.requestPermissions().then(() => {
            resolve(true);
          }).catch(() => {
            resolve(false);
          });
        }
      });
    });
  }

  /**
   * Get notification permissions status
   */
  async getPermissionsStatus(): Promise<{
    alert: boolean;
    badge: boolean;
    sound: boolean;
  }> {
    return new Promise((resolve) => {
      PushNotification.checkPermissions((permissions: PushNotificationPermissions) => {
        resolve({
          alert: permissions.alert || false,
          badge: permissions.badge || false,
          sound: permissions.sound || false,
        });
      });
    });
  }

  /**
   * Clear all scheduled notifications
   */
  async clearAllNotifications(): Promise<void> {
    PushNotification.cancelAllLocalNotifications();
    await AsyncStorage.removeItem('scheduledNotifications');
    console.log('All notifications cleared');
  }

  /**
   * Get all scheduled notifications
   */
  async getAllScheduledNotifications(): Promise<ScheduledNotification[]> {
    try {
      const stored = await AsyncStorage.getItem('scheduledNotifications');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting scheduled notifications:', error);
      return [];
    }
  }
}

export default new NotificationService();
