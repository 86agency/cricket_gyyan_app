import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import AppDrawer from "../screens/Drawercontain/AppDrawer";

const Route = () => {
  return (
    <NavigationContainer>
      <AppDrawer />
    </NavigationContainer>
  );
};

export default Route;