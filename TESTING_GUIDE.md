# Medication Tracker App - Testing Guide 🧪

## 🚀 Complete Feature Testing Checklist

### **Prerequisites**
- Android emulator running OR physical Android device connected
- Metro bundler started (`npm start`)
- All dependencies installed

---

## 📱 **Feature Testing Workflow**

### **1. OCR & Medication Entry Testing**

#### **Test Scenario A: Camera OCR**
1. Navigate to "Add Medication" screen
2. Toggle ON "Use Camera to scan prescription"
3. Tap camera button → Select "Take Photo"
4. Point camera at prescription text OR sample medication label
5. Take photo and verify OCR processing
6. **Expected Results:**
   - Text recognition confidence scores displayed
   - Medication name auto-filled (if detected)
   - Dosage and schedule auto-populated
   - Green border on auto-filled fields

#### **Test Scenario B: Gallery OCR**
1. Navigate to "Add Medication" screen  
2. Toggle ON "Use Camera to scan prescription"
3. Tap camera button → Select "Choose from Gallery"
4. Select image with text/prescription
5. **Expected Results:**
   - OCR processing with confidence indicators
   - Extracted data populated in form fields

#### **Test Scenario C: Manual Entry**
1. Navigate to "Add Medication" screen
2. Toggle OFF camera option
3. Manually enter:
   - Name: "Aspirin"
   - Dosage: "100mg"
   - Schedule: "Twice daily"
4. **Expected Results:**
   - Form accepts manual input
   - No OCR processing triggered

---

### **2. Reminder & Notification Testing**

#### **Test Scenario D: Setting Up Reminders**
1. In "Add Medication" screen (after entering medication details)
2. Scroll to "Medication Reminders" section
3. Test reminder setup:
   - Tap "Add Reminder"
   - Set time (e.g., 8:00 AM)
   - Select days (e.g., Monday, Wednesday, Friday)
   - Tap "Add Reminder" to confirm
4. **Expected Results:**
   - Reminder appears in list
   - Time and days displayed correctly
   - Can add multiple reminders

#### **Test Scenario E: Quick Schedule Presets**
1. In reminder section, test preset buttons:
   - "Once Daily" → Sets 8:00 AM, all days
   - "Twice Daily" → Sets 8:00 AM & 8:00 PM, all days  
   - "Three Times" → Sets 8:00 AM, 2:00 PM, 8:00 PM, all days
2. **Expected Results:**
   - Presets automatically populate reminders
   - Times and days set correctly

---

### **3. Home Screen & Dashboard Testing**

#### **Test Scenario F: Medication List**
1. Return to Home screen
2. Verify medication appears in "Your Medications" section
3. Tap on medication item
4. **Expected Results:**
   - Medication details displayed
   - Navigation to detail screen works

#### **Test Scenario G: Upcoming Reminders**
1. On Home screen, check "Upcoming Reminders" section
2. **Expected Results:**
   - Shows next few scheduled reminders
   - Displays medication name, time, and day
   - Visual indicators: Blue dot (today), Green dot (tomorrow)

---

### **4. Database & Persistence Testing**

#### **Test Scenario H: Data Persistence**
1. Add medication with reminders
2. Close app completely
3. Reopen app
4. **Expected Results:**
   - Medications still listed on Home screen
   - Reminders persist in upcoming section
   - No data loss

---

### **5. Error Handling Testing**

#### **Test Scenario I: Empty Form Submission**
1. Try submitting medication form without required fields
2. **Expected Results:**
   - Validation prevents submission
   - Error messages displayed

#### **Test Scenario J: OCR with Poor Image**
1. Try OCR with blurry/unclear image
2. **Expected Results:**
   - Low confidence scores displayed
   - Manual override option available
   - App doesn't crash

---

## 🎯 **Demo Script for Presentation**

### **Quick Demo Flow (5 minutes)**

1. **"Start with empty app"**
   - Show clean Home screen
   - Explain "No medications yet" state

2. **"Add medication using OCR"**
   - Navigate to Add Medication
   - Demo camera OCR feature
   - Show auto-population of fields

3. **"Set up smart reminders"**
   - Demo reminder scheduler
   - Show quick presets
   - Add multiple reminder times

4. **"View integrated dashboard"**
   - Return to Home screen
   - Point out upcoming reminders section
   - Show medication list

5. **"Highlight key features"**
   - OCR intelligence and confidence scoring
   - Flexible reminder scheduling
   - Clean, intuitive interface

---

## 🛠 **Troubleshooting Common Issues**

### **If OCR doesn't work:**
- Check camera permissions
- Ensure good lighting for photos
- Try different image angles

### **If notifications don't appear:**
- Check notification permissions
- Verify reminder times are in future
- Check device notification settings

### **If app crashes:**
- Check Metro bundler is running
- Verify all dependencies installed
- Check device/emulator compatibility

---

## 📊 **Success Metrics**

✅ **OCR System:** Text extraction working with confidence scores  
✅ **Reminder System:** Notifications scheduled and displayed  
✅ **Database:** Data persists across app sessions  
✅ **UI/UX:** Smooth navigation and intuitive interface  
✅ **Integration:** All features work together seamlessly  

**Your medication tracker app is ready for demonstration! 🎉**
