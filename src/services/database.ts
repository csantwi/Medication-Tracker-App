import SQLite from 'react-native-sqlite-storage';
import { Medication, MedicationReminder } from '../types';

// Enable promise API
SQLite.enablePromise(true);

let db: SQLite.SQLiteDatabase;

export const init = async (): Promise<void> => {
  try {
    db = await SQLite.openDatabase({
      name: 'medications.db',
      location: 'default',
    });
    
    // Create medications table
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS medications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        dosage TEXT NOT NULL,
        schedule TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create reminders table
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS medication_reminders (
        id TEXT PRIMARY KEY,
        medication_id INTEGER NOT NULL,
        time TEXT NOT NULL,
        days TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (medication_id) REFERENCES medications (id) ON DELETE CASCADE
      );
    `);
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

export const addMedication = async (
  name: string, 
  dosage: string, 
  schedule: string,
  reminders: MedicationReminder[] = []
): Promise<number> => {
  try {
    const result = await db.executeSql(
      'INSERT INTO medications (name, dosage, schedule) VALUES (?, ?, ?)',
      [name, dosage, schedule]
    );
    const medicationId = result[0].insertId;

    // Add reminders if provided
    if (reminders.length > 0) {
      await addMedicationReminders(medicationId.toString(), reminders);
    }

    return medicationId;
  } catch (error) {
    console.error('Error adding medication:', error);
    throw error;
  }
};

export const getMedications = async (): Promise<Medication[]> => {
  try {
    const result = await db.executeSql('SELECT * FROM medications ORDER BY created_at DESC');
    const medications: Medication[] = [];
    
    for (let i = 0; i < result[0].rows.length; i++) {
      const row = result[0].rows.item(i);
      const reminders = await getMedicationReminders(row.id.toString());
      
      medications.push({
        id: row.id.toString(),
        name: row.name,
        dosage: row.dosage,
        schedule: row.schedule,
        reminders,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    }
    
    return medications;
  } catch (error) {
    console.error('Error getting medications:', error);
    throw error;
  }
};

export const updateMedication = async (
  id: string, 
  name: string, 
  dosage: string, 
  schedule: string,
  reminders: MedicationReminder[] = []
): Promise<void> => {
  try {
    await db.executeSql(
      'UPDATE medications SET name = ?, dosage = ?, schedule = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, dosage, schedule, parseInt(id)]
    );

    // Update reminders
    await deleteMedicationReminders(id);
    if (reminders.length > 0) {
      await addMedicationReminders(id, reminders);
    }
  } catch (error) {
    console.error('Error updating medication:', error);
    throw error;
  }
};

export const deleteMedication = async (id: string): Promise<void> => {
  try {
    await deleteMedicationReminders(id);
    await db.executeSql('DELETE FROM medications WHERE id = ?', [parseInt(id)]);
  } catch (error) {
    console.error('Error deleting medication:', error);
    throw error;
  }
};

export const addMedicationReminders = async (
  medicationId: string,
  reminders: MedicationReminder[]
): Promise<void> => {
  try {
    for (const reminder of reminders) {
      await db.executeSql(
        'INSERT INTO medication_reminders (id, medication_id, time, days, is_active) VALUES (?, ?, ?, ?, ?)',
        [
          reminder.id,
          parseInt(medicationId),
          reminder.time,
          JSON.stringify(reminder.days),
          reminder.isActive ? 1 : 0,
        ]
      );
    }
  } catch (error) {
    console.error('Error adding medication reminders:', error);
    throw error;
  }
};

export const getMedicationReminders = async (medicationId: string): Promise<MedicationReminder[]> => {
  try {
    const result = await db.executeSql(
      'SELECT * FROM medication_reminders WHERE medication_id = ? ORDER BY time',
      [parseInt(medicationId)]
    );
    
    const reminders: MedicationReminder[] = [];
    
    for (let i = 0; i < result[0].rows.length; i++) {
      const row = result[0].rows.item(i);
      reminders.push({
        id: row.id,
        medicationId: row.medication_id.toString(),
        time: row.time,
        days: JSON.parse(row.days),
        isActive: row.is_active === 1,
      });
    }
    
    return reminders;
  } catch (error) {
    console.error('Error getting medication reminders:', error);
    throw error;
  }
};

export const deleteMedicationReminders = async (medicationId: string): Promise<void> => {
  try {
    await db.executeSql('DELETE FROM medication_reminders WHERE medication_id = ?', [parseInt(medicationId)]);
  } catch (error) {
    console.error('Error deleting medication reminders:', error);
    throw error;
  }
};