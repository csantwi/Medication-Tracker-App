import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, Button, StyleSheet, RefreshControl, Alert, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MedicationItem from '../components/MedicationItem';
import { Medication, MedicationReminder, RootStackParamList } from '../types';
import { getMedications, init, getMedicationReminders } from '../services/database';
import notificationService from '../services/notificationService';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

const HomeScreen = () => {
    const navigation = useNavigation<HomeScreenNavigationProp>();
    const [medications, setMedications] = useState<Medication[]>([]);
    const [upcomingReminders, setUpcomingReminders] = useState<Array<{
        medicationName: string;
        time: string;
        isToday: boolean;
    }>>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadMedications = async () => {
        try {
            const meds = await getMedications();
            setMedications(meds);
        } catch (error) {
            Alert.alert('Error', 'Failed to load medications');
            console.error('Error loading medications:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const loadUpcomingReminders = async () => {
        try {
            const reminders = await notificationService.getUpcomingReminders(5);
            setUpcomingReminders(reminders);
        } catch (error) {
            console.error('Error loading upcoming reminders:', error);
        }
    };

    const initializeDatabase = async () => {
        try {
            await init();
            console.log('Database initialized');
        } catch (error) {
            Alert.alert('Error', 'Failed to initialize database');
            console.error('Database initialization error:', error);
        }
    };

    useEffect(() => {
        const setup = async () => {
            await initializeDatabase();
            await notificationService.initialize();
            await loadMedications();
            await loadUpcomingReminders();
        };
        setup();
    }, []);

    // Refresh medications when screen comes into focus
    useFocusEffect(
        useCallback(() => {
            if (!loading) {
                loadMedications();
                loadUpcomingReminders();
            }
        }, [loading])
    );

    const onRefresh = () => {
        setRefreshing(true);
        Promise.all([loadMedications(), loadUpcomingReminders()]);
    };

    const renderUpcomingReminder = ({ item }: { item: { medicationName: string; time: string; isToday: boolean; } }) => (
        <View style={styles.reminderItem}>
            <View style={styles.reminderInfo}>
                <Text style={styles.reminderMedication}>{item.medicationName}</Text>
                <Text style={styles.reminderTime}>
                    {item.isToday ? 'Today' : 'Tomorrow'} at {item.time}
                </Text>
            </View>
            <View style={[styles.reminderIndicator, item.isToday ? styles.todayIndicator : styles.tomorrowIndicator]} />
        </View>
    );

    const renderItem = ({ item }: { item: Medication }) => (
        <MedicationItem 
            name={item.name} 
            dosage={item.dosage} 
            schedule={item.schedule} 
            onPress={() => navigation.navigate('MedicationDetail', { medication: item })}
        />
    );

    const renderEmptyList = () => (
        <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No medications added yet</Text>
            <Text style={styles.emptySubtext}>Tap "Add Medication" to get started</Text>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <Text>Loading medications...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            {/* Upcoming Reminders Section */}
            {upcomingReminders.length > 0 && (
                <View style={styles.remindersSection}>
                    <Text style={styles.sectionTitle}>Upcoming Reminders</Text>
                    <FlatList
                        data={upcomingReminders}
                        renderItem={renderUpcomingReminder}
                        keyExtractor={(item, index) => `reminder-${index}`}
                        scrollEnabled={false}
                        showsVerticalScrollIndicator={false}
                    />
                </View>
            )}

            {/* Medications Section */}
            <View style={styles.medicationsSection}>
                <Text style={styles.sectionTitle}>Your Medications</Text>
                {medications.length > 0 ? (
                    <FlatList 
                        data={medications} 
                        renderItem={renderItem} 
                        keyExtractor={(item: Medication) => item.id}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                        }
                        scrollEnabled={false}
                        showsVerticalScrollIndicator={false}
                    />
                ) : (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No medications added yet</Text>
                        <Text style={styles.emptySubtext}>Tap "Add Medication" to get started</Text>
                    </View>
                )}
            </View>

            <View style={styles.addButtonContainer}>
                <Button 
                    title="Add Medication" 
                    onPress={() => navigation.navigate('AddMedication', {})} 
                />
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyListContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 50,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#666',
        marginBottom: 10,
    },
    emptySubtext: {
        fontSize: 16,
        color: '#999',
    },
    addButtonContainer: {
        padding: 20,
        backgroundColor: '#fff',
    },
    remindersSection: {
        backgroundColor: '#ffffff',
        margin: 15,
        marginBottom: 10,
        borderRadius: 12,
        padding: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    medicationsSection: {
        backgroundColor: '#ffffff',
        margin: 15,
        marginTop: 5,
        borderRadius: 12,
        padding: 15,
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
    reminderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 15,
        backgroundColor: '#f8f9fa',
        borderRadius: 8,
        marginBottom: 8,
    },
    reminderInfo: {
        flex: 1,
    },
    reminderMedication: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    reminderTime: {
        fontSize: 14,
        color: '#666',
    },
    reminderIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginLeft: 15,
    },
    todayIndicator: {
        backgroundColor: '#007AFF',
    },
    tomorrowIndicator: {
        backgroundColor: '#34C759',
    },
});

export default HomeScreen;