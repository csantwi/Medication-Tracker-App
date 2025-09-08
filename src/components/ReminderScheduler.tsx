import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import DatePicker from 'react-native-date-picker';
import { MedicationReminder } from '../types';

interface ReminderSchedulerProps {
  reminders: MedicationReminder[];
  onRemindersChange: (reminders: MedicationReminder[]) => void;
  style?: any;
}

const DAYS_OF_WEEK = [
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
];

const QUICK_SCHEDULES = [
  { label: 'Daily', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] },
  { label: 'Every Other Day', days: [] }, // Custom logic needed
];

const ReminderScheduler: React.FC<ReminderSchedulerProps> = ({
  reminders,
  onRemindersChange,
  style,
}) => {
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [editingReminder, setEditingReminder] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState(new Date());

  const generateReminderId = () => {
    return `reminder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const addNewReminder = () => {
    const now = new Date();
    const newReminder: MedicationReminder = {
      id: generateReminderId(),
      medicationId: '', // This will be set when saving the medication
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      days: [1, 2, 3, 4, 5], // Default to weekdays
      isActive: true,
    };
    // Add the new reminder
    onRemindersChange([...reminders, newReminder]);

    // Prompt the user to set the time now (safe: don't auto-open without consent)
    Alert.alert(
      'Reminder added',
      'Set a custom time now or keep the default current time?',
      [
        {
          text: 'Set Time',
          onPress: () => {
            // Small delay to allow parent state to update before opening the picker
            setTimeout(() => {
              const date = new Date();
              date.setHours(now.getHours(), now.getMinutes());
              setSelectedTime(date);
              setEditingReminder(newReminder.id);
              setShowTimePicker(true);
            }, 50);
          },
        },
        { text: 'Keep Default', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const updateReminder = (id: string, updates: Partial<MedicationReminder>) => {
    const updatedReminders = reminders.map((reminder) =>
      reminder.id === id ? { ...reminder, ...updates } : reminder
    );
    onRemindersChange(updatedReminders);
  };

  const deleteReminder = (id: string) => {
    Alert.alert(
      'Delete Reminder',
      'Are you sure you want to delete this reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updatedReminders = reminders.filter((reminder) => reminder.id !== id);
            onRemindersChange(updatedReminders);
          },
        },
      ]
    );
  };

  const openTimePicker = (reminderId: string) => {
    const reminder = reminders.find((r) => r.id === reminderId);
    if (reminder) {
      const [hours, minutes] = reminder.time.split(':').map(Number);
      const date = new Date();
      date.setHours(hours, minutes);
      setSelectedTime(date);
      setEditingReminder(reminderId);
      setShowTimePicker(true);
    }
  };

  // Accept an optional Date parameter from the DatePicker's onConfirm
  const confirmTimeChange = (date?: Date) => {
    const usedDate = date || selectedTime;
    if (editingReminder) {
      const timeString = `${usedDate.getHours().toString().padStart(2, '0')}:${usedDate.getMinutes().toString().padStart(2, '0')}`;
      updateReminder(editingReminder, { time: timeString });
    }
    setShowTimePicker(false);
    setEditingReminder(null);
  };

  const toggleDay = (reminderId: string, day: number) => {
    const reminder = reminders.find((r) => r.id === reminderId);
    if (reminder) {
      const newDays = reminder.days.includes(day)
        ? reminder.days.filter((d) => d !== day)
        : [...reminder.days, day].sort();
      updateReminder(reminderId, { days: newDays });
    }
  };

  const applyQuickSchedule = (reminderId: string, schedule: typeof QUICK_SCHEDULES[0]) => {
    if (schedule.label === 'Every Other Day') {
      // For every other day, start with today and add every 2 days
      const today = new Date().getDay();
      const days: number[] = [];
      for (let i = 0; i < 7; i += 2) {
        days.push((today + i) % 7);
      }
      updateReminder(reminderId, { days: days.sort() });
    } else {
      updateReminder(reminderId, { days: schedule.days });
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  const formatDays = (days: number[]) => {
    if (days.length === 7) return 'Daily';
    if (days.length === 5 && days.every((d) => d >= 1 && d <= 5)) return 'Weekdays';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
    return days.map((d) => DAYS_OF_WEEK[d].label).join(', ');
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <Text style={styles.title}>Medication Reminders</Text>
        <TouchableOpacity style={styles.addButton} onPress={addNewReminder}>
          <Text style={styles.addButtonText}>+ Add Reminder</Text>
        </TouchableOpacity>
      </View>

      {reminders.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No reminders set</Text>
          <Text style={styles.emptySubtext}>
            Add reminders to get notified when it's time to take your medication
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.remindersList} nestedScrollEnabled>
          {reminders.map((reminder) => (
            <View key={reminder.id} style={styles.reminderCard}>
              {/* Header with toggle and delete */}
              <View style={styles.reminderHeader}>
                <View style={styles.reminderToggle}>
                  <Switch
                    value={reminder.isActive}
                    onValueChange={(value) => updateReminder(reminder.id, { isActive: value })}
                    trackColor={{ false: '#e9ecef', true: '#007AFF' }}
                    thumbColor={reminder.isActive ? '#ffffff' : '#ffffff'}
                  />
                  <Text style={styles.toggleLabel}>
                    {reminder.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteReminder(reminder.id)}
                >
                  <Text style={styles.deleteButtonText}>🗑️</Text>
                </TouchableOpacity>
              </View>

              {/* Time Selection */}
              <TouchableOpacity
                style={styles.timeSelector}
                onPress={() => openTimePicker(reminder.id)}
              >
                <Text style={styles.sectionLabel}>Time</Text>
                <Text style={styles.timeText}>{formatTime(reminder.time)}</Text>
              </TouchableOpacity>

              {/* Quick Schedules */}
              <Text style={styles.sectionLabel}>Quick Schedules</Text>
              <View style={styles.quickSchedules}>
                {QUICK_SCHEDULES.map((schedule) => (
                  <TouchableOpacity
                    key={schedule.label}
                    style={styles.quickScheduleButton}
                    onPress={() => applyQuickSchedule(reminder.id, schedule)}
                  >
                    <Text style={styles.quickScheduleText}>{schedule.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Day Selection */}
              <Text style={styles.sectionLabel}>Days ({formatDays(reminder.days)})</Text>
              <View style={styles.daysContainer}>
                {DAYS_OF_WEEK.map((day) => (
                  <TouchableOpacity
                    key={day.value}
                    style={[
                      styles.dayButton,
                      reminder.days.includes(day.value) && styles.selectedDay,
                    ]}
                    onPress={() => toggleDay(reminder.id, day.value)}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        reminder.days.includes(day.value) && styles.selectedDayText,
                      ]}
                    >
                      {day.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Time Picker Modal */}
      <DatePicker
        modal
        open={showTimePicker}
        date={selectedTime}
        mode="time"
        // Keep the selectedTime in sync while the user interacts with the picker
        onDateChange={(d: Date) => setSelectedTime(d)}
        // onConfirm will pass the picked Date -> confirmTimeChange accepts it
        onConfirm={(d: Date) => confirmTimeChange(d)}
        onCancel={() => {
          setShowTimePicker(false);
          setEditingReminder(null);
        }}
        title="Select Reminder Time"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 15,
    marginVertical: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  remindersList: {
    maxHeight: 400,
  },
  reminderCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  reminderToggle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleLabel: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  deleteButton: {
    padding: 5,
  },
  deleteButtonText: {
    fontSize: 18,
  },
  timeSelector: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  timeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  quickSchedules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  quickScheduleButton: {
    backgroundColor: '#e9ecef',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  quickScheduleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayButton: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedDay: {
    backgroundColor: '#007AFF',
  },
  dayText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  selectedDayText: {
    color: 'white',
  },
});

export default ReminderScheduler;
