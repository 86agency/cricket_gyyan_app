// write a component with name test add one btn inside return 

import React from "react";
    import { View, Text, Pressable, StyleSheet } from "react-native";

const Test = () => {
  const styles = StyleSheet.create({
    button: {
      backgroundColor: "blue",
      padding: 10,
      borderRadius: 5,
    },
  });
    return (
    <View>
      <Text>Test</Text>
      <Pressable onPress={() => {}} style={styles.button}>
        <Text>Click me</Text>
      </Pressable>
    </View>
  );
};

export default Test;