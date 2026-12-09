
import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';

export default function ProfileScreen() {
  const { user, loading, login, signup, logout } = useAuth();
  const router = useRouter();

  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Required', 'Email aur password enter karo.');
      return;
    }

    if (isSignup) {
      if (name.trim().length < 2) {
        Alert.alert('Required', 'Apna full name enter karo.');
        return;
      }

      if (password.length < 8) {
        Alert.alert('Invalid password', 'Password kam se kam 8 characters ka hona chahiye.');
        return;
      }

      if (password !== confirmPassword) {
        Alert.alert('Password mismatch', 'Dono passwords match nahi kar rahe.');
        return;
      }
    }

    try {
      setSubmitting(true);

      if (isSignup) {
        await signup(name.trim(), email.trim(), password);
        Alert.alert(
          'Account created',
          'Registration successful! Ab login karo.'
        );
        setIsSignup(false);
        setPassword('');
        setConfirmPassword('');
      } else {
        await login(email.trim(), password);
        setPassword('');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      Alert.alert('Error', 'Logout nahi ho paya.');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#c62828" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (user) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user.name || user.email || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>

          <Text style={styles.title}>My Profile</Text>
          <Text style={styles.subtitle}>Welcome to India Voice</Text>

          <View style={styles.infoBox}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>{user.name || 'Not available'}</Text>

            <Text style={styles.label}>Email Address</Text>
            <Text style={styles.value}>{user.email || 'Not available'}</Text>

            <Text style={styles.label}>Account Role</Text>
            <Text style={styles.value}>Public User</Text>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.buttonText}>Logout</Text>
          </TouchableOpacity>

          <TouchableOpacity
  style={styles.logoutButton}
  onPress={() => router.push('/post-news')}
>
  <Text style={styles.buttonText}>Post News</Text>
</TouchableOpacity>


<TouchableOpacity
  style={styles.logoutButton}
  onPress={() => router.push('/post-grievance')}
>
  <Text style={styles.buttonText}>Post Grievance</Text>
</TouchableOpacity>

<TouchableOpacity
  style={styles.logoutButton}
  onPress={() => router.push('/feedback-status')}
>
  <Text style={styles.buttonText}>Feedback Status</Text>
</TouchableOpacity>

    {/* INDIVIDUAL BRANDING */}
<TouchableOpacity
  style={styles.logoutButton}
  onPress={() => router.push('/individual')}
>
  <Text style={styles.buttonText}>Individual Branding</Text>
</TouchableOpacity>

{/* ORGANIZATION BRANDING */}
<TouchableOpacity
  style={styles.logoutButton}
  onPress={() => router.push('/Organization-Branding')}
>
  <Text style={styles.buttonText}>Organization Branding</Text>
</TouchableOpacity>


        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.logo}>INDIA VOICE</Text>
        <Text style={styles.title}>
          {isSignup ? 'Create Account' : 'Welcome Back'}
        </Text>
        <Text style={styles.subtitle}>
          {isSignup
            ? 'Register as an India Voice contributor'
            : 'Login to your India Voice account'}
        </Text>

        {isSignup && (
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            placeholderTextColor="#999999"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
        )}

        <TextInput
  style={styles.input}
  placeholder="Email Address"
  placeholderTextColor="#999999"
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
  autoCapitalize="none"
/>

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#999999"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {isSignup && (
          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            placeholderTextColor="#999999"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />
        )}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {isSignup ? 'Create Account' : 'Login'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setIsSignup(!isSignup);
            setPassword('');
            setConfirmPassword('');
          }}
        >
          <Text style={styles.switchText}>
            {isSignup
              ? 'Already have an account? Login'
              : "Don't have an account? Sign Up"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  loadingText: {
    marginTop: 12,
    color: '#666',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 22,
    elevation: 3,
  },
  logo: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#c62828',
    textAlign: 'center',
    marginBottom: 15,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#c62828',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#222',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#777',
    marginTop: 7,
    marginBottom: 22,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 9,
    padding: 14,
    fontSize: 15,
    marginBottom: 14,
    backgroundColor: '#ffffff',
  },
  primaryButton: {
    backgroundColor: '#c62828',
    padding: 15,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 5,
  },
  logoutButton: {
    backgroundColor: '#c62828',
    padding: 15,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 22,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  switchText: {
    color: '#c62828',
    textAlign: 'center',
    marginTop: 20,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: '#f8f8f8',
    padding: 16,
    borderRadius: 10,
    marginTop: 20,
  },
  label: {
    color: '#888',
    fontSize: 13,
    marginTop: 12,
  },
  value: {
    color: '#222',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
});
