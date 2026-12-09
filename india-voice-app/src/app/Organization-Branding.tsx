
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/context/AuthContext';
import { API_BASE } from '../constants/api';


const LOCATION_API = 'https://india-lgd-index-api.vercel.app/v1';
const TOKEN_KEY = 'iv_public_token';

type Option = {
  code: string;
  name: string;
};

const organizationTypes = [
  'Company',
  'Business',
  'NGO',
  'Educational Institution',
  'Government Organization',
  'Other',
];

const services = [
  'Logo and identity design',
  'Corporate branding',
  'Social media management',
  'Digital marketing',
  'News/media coverage',
  'Promotional campaigns',
  'Business promotion',
  'Other',
];

export default function OrganizationBranding() {
  const { user } = useAuth();

  const [form, setForm] = useState({
    organizationName: '',
    organizationType: '',
    contactName: user?.name || user?.fullName || '',
    designation: '',
    officialEmail: user?.email || '',
    mobile: '',
    website: '',
    city: '',
    state: '',
    district: '',
    address: '',
    targetAudience: '',
    budget: '',
    timeline: '',
    description: '',
  });

  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [states, setStates] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [selectedStateCode, setSelectedStateCode] = useState('');

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerType, setPickerType] = useState<'type' | 'state' | 'district'>('type');

  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    setForm(prev => ({
      ...prev,
      contactName: user?.name || user?.fullName || '',
      officialEmail: user?.email || '',
    }));
  }, [user]);

  // Fetch states
  useEffect(() => {
    const fetchStates = async () => {
      setLoadingStates(true);
      setLocationError('');

      try {
        const response = await fetch(`${LOCATION_API}/states`);

        if (!response.ok) {
          throw new Error('Unable to load states');
        }

        const result = await response.json();
        setStates(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        console.error('State API Error:', error);
        setLocationError('Unable to load states. Please try again.');
      } finally {
        setLoadingStates(false);
      }
    };

    fetchStates();
  }, []);

  // Fetch districts when state changes
  useEffect(() => {
    if (!selectedStateCode) {
      setDistricts([]);
      return;
    }

    const controller = new AbortController();

    const fetchDistricts = async () => {
      setLoadingDistricts(true);
      setLocationError('');

      try {
        const response = await fetch(
          `${LOCATION_API}/districts?state=${selectedStateCode}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Unable to load districts');
        }

        const result = await response.json();
        setDistricts(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('District API Error:', error);
          setLocationError('Unable to load districts. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDistricts(false);
        }
      }
    };

    fetchDistricts();

    return () => controller.abort();
  }, [selectedStateCode]);

  const updateField = (key: string, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const toggleService = (service: string) => {
    setSelectedServices(prev =>
      prev.includes(service)
        ? prev.filter(item => item !== service)
        : [...prev, service]
    );
  };

  const openPicker = (type: 'type' | 'state' | 'district') => {
    setPickerType(type);
    setPickerVisible(true);
  };

  const selectOption = (item: Option | string) => {
    if (pickerType === 'type' && typeof item === 'string') {
      updateField('organizationType', item);
    }

    if (pickerType === 'state' && typeof item !== 'string') {
      setSelectedStateCode(item.code);
      updateField('state', item.name);
      updateField('district', '');
    }

    if (pickerType === 'district' && typeof item !== 'string') {
      updateField('district', item.name);
    }

    setPickerVisible(false);
  };

  const pickFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const validFiles = result.assets.filter(file => {
        if (file.size && file.size > 10 * 1024 * 1024) {
          Alert.alert('File too large', `${file.name} exceeds 10 MB.`);
          return false;
        }
        return true;
      });

      setFiles(prev => [...prev, ...validFiles]);
    } catch (error) {
      console.error('File Picker Error:', error);
      Alert.alert('Error', 'Unable to select files.');
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setForm({
      organizationName: '',
      organizationType: '',
      contactName: user?.name || user?.fullName || '',
      designation: '',
      officialEmail: user?.email || '',
      mobile: '',
      website: '',
      city: '',
      state: '',
      district: '',
      address: '',
      targetAudience: '',
      budget: '',
      timeline: '',
      description: '',
    });

    setSelectedServices([]);
    setFiles([]);
    setSelectedStateCode('');
    setDistricts([]);
  };

  const submitForm = async () => {
    const requiredFields = [
      form.organizationName,
      form.organizationType,
      form.contactName,
      form.designation,
      form.officialEmail,
      form.mobile,
      form.city,
      form.state,
      form.district,
      form.address,
      form.description,
    ];

    if (requiredFields.some(value => !value.trim())) {
      Alert.alert('Required fields', 'Please fill all required fields.');
      return;
    }

    if (!selectedServices.length) {
      Alert.alert('Select services', 'Please select at least one branding service.');
      return;
    }

    if (!/^[0-9]{10}$/.test(form.mobile.trim())) {
      Alert.alert('Invalid mobile', 'Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);

    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Please login before submitting your request.');
      }

      const payload = {
        ...form,
        brandingType: 'organization',
        services: selectedServices,
      };

      const formData = new FormData();
      formData.append('data', JSON.stringify(payload));

      // Website backend uses the "references" field
      files.forEach(file => {
        formData.append('references', {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
        } as any);
      });

      const xhr = new XMLHttpRequest();

      xhr.open(
        'POST',
        `${API_BASE}/api/community/branding-requests`
      );

      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.onload = async () => {
        setLoading(false);

        let response: any = {};

        try {
          response = JSON.parse(xhr.responseText);
        } catch {
          response = {};
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          Alert.alert(
            'Success',
            'Your branding request has been submitted successfully.',
            [{ text: 'OK', onPress: resetForm }]
          );
        } else {
          if (xhr.status === 401) {
            await SecureStore.deleteItemAsync(TOKEN_KEY);
          }

          Alert.alert(
            'Submission failed',
            response.message || `Server error: ${xhr.status}`
          );
        }
      };

      xhr.onerror = () => {
        setLoading(false);
        Alert.alert('Network Error', 'Unable to connect to the server.');
      };

      xhr.send(formData);
    } catch (error: any) {
      setLoading(false);
      Alert.alert('Error', error.message || 'Something went wrong.');
    }
  };

  const Field = ({
    label,
    field,
    required = false,
    multiline = false,
    editable = true,
    keyboardType = 'default',
    placeholder,
  }: any) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? ' *' : ''}
      </Text>

      <TextInput
        style={[
          styles.input,
          multiline && styles.multiline,
          !editable && styles.disabledInput,
        ]}
        value={(form as any)[field]}
        onChangeText={value => updateField(field, value)}
        placeholder={placeholder || `Enter ${label.toLowerCase()}`}
        placeholderTextColor="#999"
        editable={editable}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={field === 'officialEmail' ? 'none' : 'sentences'}
      />
    </View>
  );

  const PickerField = ({
    label,
    value,
    type,
    required = false,
    disabled = false,
    loadingText,
  }: any) => (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}{required ? ' *' : ''}
      </Text>

      <TouchableOpacity
        style={[styles.pickerButton, disabled && styles.disabledInput]}
        disabled={disabled}
        onPress={() => openPicker(type)}
      >
        <Text style={value ? styles.pickerValue : styles.placeholder}>
          {loadingText || value || `Select ${label}`}
        </Text>
        <Text style={styles.arrow}>⌄</Text>
      </TouchableOpacity>
    </View>
  );

  const pickerItems =
    pickerType === 'type'
      ? organizationTypes
      : pickerType === 'state'
        ? states
        : districts;

  const pickerTitle =
    pickerType === 'type'
      ? 'Select Organization Type'
      : pickerType === 'state'
        ? 'Select State'
        : 'Select District';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.eyebrow}>INDIA VOICE SERVICES</Text>
        <Text style={styles.title}>Organization Branding</Text>
        <Text style={styles.subtitle}>
          Tell us about your organization and branding goals. Our team will
          contact you to discuss the next steps.
        </Text>

        {locationError ? (
          <Text style={styles.error}>{locationError}</Text>
        ) : null}

        {/* ORGANIZATION & CONTACT INFORMATION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Organization & Contact Information
          </Text>

          <Field
            label="Organization / Company Name"
            field="organizationName"
            required
          />

          <PickerField
            label="Organization Type"
            value={form.organizationType}
            type="type"
            required
          />

          <Field
            label="Contact Person's Name"
            field="contactName"
            required
            editable={false}
          />

          <Field
            label="Designation"
            field="designation"
            required
          />

          <Field
            label="Official Email"
            field="officialEmail"
            required
            editable={false}
            keyboardType="email-address"
          />

          <Field
            label="Mobile Number"
            field="mobile"
            required
            keyboardType="phone-pad"
          />

          <Field
            label="Website URL (optional)"
            field="website"
            keyboardType="url"
          />

          <Field
            label="City"
            field="city"
            required
          />

          <PickerField
            label="State"
            value={form.state}
            type="state"
            required
            loadingText={loadingStates ? 'Loading states...' : undefined}
            disabled={loadingStates}
          />

          <PickerField
            label="District"
            value={form.district}
            type="district"
            required
            disabled={!selectedStateCode || loadingDistricts}
            loadingText={
              loadingDistricts ? 'Loading districts...' : undefined
            }
          />

          <Field
            label="Office Address"
            field="address"
            required
            multiline
          />
        </View>

        {/* BRANDING REQUIREMENTS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Branding Requirements</Text>

          <Text style={styles.helper}>
            Select all services you are interested in *
          </Text>

          {services.map(service => {
            const checked = selectedServices.includes(service);

            return (
              <TouchableOpacity
                key={service}
                style={styles.checkRow}
                onPress={() => toggleService(service)}
              >
                <View style={[styles.checkbox, checked && styles.checked]}>
                  {checked ? <Text style={styles.tick}>✓</Text> : null}
                </View>
                <Text style={styles.checkText}>{service}</Text>
              </TouchableOpacity>
            );
          })}

          <Field
            label="Target Audience"
            field="targetAudience"
            multiline
          />

          <Field
            label="Budget Range (optional)"
            field="budget"
            placeholder="e.g. ₹10,000 - ₹50,000"
          />

          <Field
            label="Expected Completion Timeline"
            field="timeline"
            placeholder="e.g. 2 weeks / 1 month"
          />

          <Field
            label="Organization Description"
            field="description"
            required
            multiline
            placeholder="Describe your organization and branding requirements"
          />
        </View>

        {/* REFERENCE FILES */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reference Files</Text>

          <Text style={styles.helper}>
            Upload relevant logos, images or documents. Maximum 10 MB each.
          </Text>

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={pickFiles}
          >
            <Text style={styles.uploadText}>
              + Select Reference Files
            </Text>
          </TouchableOpacity>

          {files.map((file, index) => (
            <View key={`${file.uri}-${index}`} style={styles.fileRow}>
              <Text style={styles.fileName} numberOfLines={2}>
                {file.name}
              </Text>

              <TouchableOpacity onPress={() => removeFile(index)}>
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.disabledButton]}
          onPress={submitForm}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit Branding Request</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* DROPDOWN MODAL */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{pickerTitle}</Text>

              <TouchableOpacity onPress={() => setPickerVisible(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={pickerItems as any[]}
              keyExtractor={(item: any, index) =>
                typeof item === 'string'
                  ? item
                  : item.code || String(index)
              }
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  {pickerType === 'state'
                    ? 'No states available.'
                    : pickerType === 'district'
                      ? 'No districts available.'
                      : 'No options available.'}
                </Text>
              }
              renderItem={({ item }: any) => {
                const label =
                  typeof item === 'string' ? item : item.name;

                return (
                  <TouchableOpacity
                    style={styles.modalOption}
                    onPress={() => selectOption(item)}
                  >
                    <Text style={styles.modalOptionText}>{label}</Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  content: {
    padding: 18,
    paddingBottom: 45,
  },
  eyebrow: {
    color: '#b23a32',
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 2,
    marginBottom: 8,
    paddingTop: 50,
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#14213d',
  },
  subtitle: {
    color: '#666',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 20,
  },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    marginBottom: 17,
  },
  sectionTitle: {
    color: '#14213d',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 17,
  },
  field: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: '#222',
    fontSize: 15,
  },
  multiline: {
    minHeight: 95,
    textAlignVertical: 'top',
  },
  disabledInput: {
    backgroundColor: '#eee',
    color: '#777',
  },
  pickerButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 9,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerValue: {
    color: '#222',
    fontSize: 15,
  },
  placeholder: {
    color: '#999',
    fontSize: 15,
  },
  arrow: {
    color: '#555',
    fontSize: 20,
  },
  helper: {
    color: '#777',
    fontSize: 13,
    marginBottom: 14,
    lineHeight: 19,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 5,
    marginRight: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: {
    backgroundColor: '#14213d',
    borderColor: '#14213d',
  },
  tick: {
    color: '#fff',
    fontWeight: 'bold',
  },
  checkText: {
    color: '#333',
    fontSize: 14,
    flex: 1,
  },
  uploadButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#14213d',
    borderRadius: 9,
    padding: 14,
    alignItems: 'center',
  },
  uploadText: {
    color: '#14213d',
    fontWeight: 'bold',
  },
  fileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 11,
    backgroundColor: '#f5f6fa',
    marginTop: 9,
    borderRadius: 8,
  },
  fileName: {
    flex: 1,
    color: '#333',
    marginRight: 10,
    fontSize: 13,
  },
  removeText: {
    color: '#c62828',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#14213d',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5,
  },
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
  error: {
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 22,
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    maxHeight: '75%',
    padding: 17,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#14213d',
  },
  closeButton: {
    color: '#555',
    fontSize: 20,
    padding: 4,
  },
  modalOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalOptionText: {
    fontSize: 15,
    color: '#333',
  },
  emptyText: {
    textAlign: 'center',
    color: '#777',
    padding: 20,
  },
});
