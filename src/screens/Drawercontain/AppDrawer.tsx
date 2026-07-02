import { Text } from "react-native";
import React, { Suspense } from "react";
import { createDrawerNavigator } from "@react-navigation/drawer";
import CustomDrawer from "./CustomDrawer";
import StackScreen from "../../Route/StackScreen";

const Drawer = createDrawerNavigator();

const renderDrawerContent = (props: any) => <CustomDrawer {...props} />;

const AppDrawer = () => {
  return (
    <Suspense fallback={<Text>loading...</Text>}>
      <Drawer.Navigator
        initialRouteName="Stack"
        screenOptions={{
          headerShown: false,
          swipeEnabled: false, // 👈 disable drawer swipe globally
          drawerStyle: {
            width: "78%",
          },
        }}
        drawerContent={renderDrawerContent}
      >
        <Drawer.Screen
          name="Stack"
          component={StackScreen}
          options={{
            lazy: true,
          }}
        />
      </Drawer.Navigator>
    </Suspense>
  )
}

export default AppDrawer