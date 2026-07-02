import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, Alert, Pressable } from "react-native";
import Colors from "../../../Theme/colors";
import { REDUX_CONFIG } from "../../../redux/config";

const FeedbackScreen = () => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");

  const handleSubmit = async () => {
    if (!title || !description || !email) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    const payload = {
      title,
      description,
      email,
    };

    try {
      const res = await fetch(`${REDUX_CONFIG.IMG_BASE_URL}/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        Alert.alert("Success", "Feedback submitted successfully");
        setTitle("");
        setDescription("");
        setEmail("");
      } else {
        Alert.alert("Error", "Something went wrong");
      }
    } catch {
      Alert.alert("Error", "Network error");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.formCard}>
        {/* Support Message */}
        <Text style={styles.supportText}>
          For any issues or suggestions, please contact us. Our support team
          will respond within 72 hours.
        </Text>

        {/* Title */}
        <TextInput
          placeholder="Title"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={title}
          onChangeText={setTitle}
          style={styles.input}
        />

        {/* Description */}
        <TextInput
          placeholder="Description"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.descriptionInput]}
          multiline
          textAlignVertical="top"
        />

        {/* Email */}
        <TextInput
          placeholder="Email"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          keyboardType="email-address"
        />
        <Pressable style={styles.button} onPress={handleSubmit}>
          <Text style={styles.buttonText}>Submit Feedback</Text>
        </Pressable>
      </View>
    </View>
  );
};

export default FeedbackScreen;

const PLACEHOLDER_COLOR = "#B8B8B8";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 16,
    paddingTop: 34,
  },
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  supportText: {
    marginBottom: 24,
    fontSize: 15,
    lineHeight: 22,
    color: "#64748B",
  },
  input: {
    borderWidth: 1,
    borderColor: "#D8DDE4",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
    color: Colors.text,
    fontSize: 15,
  },
  descriptionInput: {
    minHeight: 116,
  },
  button: {
    marginTop: 22,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
        });