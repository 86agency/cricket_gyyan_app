import React from "react";
import { FlatList, Image, StyleSheet, View } from "react-native";
import { HOME_FLAG_CODES, flagUrlForCode } from "../HomeDummy";

const CountryFlagsRow = () => {
  return (
    <FlatList
      horizontal
      data={HOME_FLAG_CODES}
      keyExtractor={(code) => code}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <View style={styles.flagWrap}>
          <Image
            source={{ uri: flagUrlForCode(item) }}
            style={styles.flag}
            resizeMode="cover"
          />
        </View>
      )}
    />
  );
};

export default CountryFlagsRow;
const styles = StyleSheet.create({
  list: {
    paddingVertical: 12,
  },
  flagWrap: {
    width: 55,
    height: 44,
    // borderRadius: 22,
    overflow: "hidden",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  flag: {
    width: "100%",
    height: "100%",
  },
});

