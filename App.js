// App.js
import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Typography } from './src/theme/colors';

// Screens
import DashboardScreen from './src/screens/DashboardScreen';
import FrameworkScreen from './src/screens/FrameworkScreen';
import NotesScreen from './src/screens/NotesScreen';
import ToolsScreen from './src/screens/ToolsScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import AIAnalyzerScreen from './src/screens/AIAnalyzerScreen';
import AIResultScreen from './src/screens/AIResultScreen';
import AddTargetScreen from './src/screens/AddTargetScreen';
import TargetDetailScreen from './src/screens/TargetDetailScreen';
import AddNoteScreen from './src/screens/AddNoteScreen';
import AddFindingScreen from './src/screens/AddFindingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import GlobalSearchScreen from './src/screens/GlobalSearchScreen';
import AnalyticsScreen from './src/screens/AnalyticsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textDim,
        tabBarLabelStyle: { fontSize: 9, fontFamily: Typography.fontFamilyBold, fontWeight: '600' },
        tabBarIcon: ({ focused, color }) => {
          const icons = {
            Dashboard: focused ? 'grid' : 'grid-outline',
            Framework: focused ? 'checkbox' : 'checkbox-outline',
            Notes: focused ? 'document-text' : 'document-text-outline',
            Tools: focused ? 'construct' : 'construct-outline',
            Reports: focused ? 'bug' : 'bug-outline',
            Analytics: focused ? 'stats-chart' : 'stats-chart-outline',
            AI: focused ? 'flash' : 'flash-outline',
          };
          return <Ionicons name={icons[route.name]} size={21} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Framework" component={FrameworkScreen} />
      <Tab.Screen name="Notes" component={NotesScreen} />
      <Tab.Screen name="Tools" component={ToolsScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} />
      <Tab.Screen name="AI" component={AIAnalyzerScreen}
        options={{ tabBarActiveTintColor: Colors.accent, tabBarLabel: 'AI Hunt' }} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: Colors.accent,
            background: Colors.bg,
            card: Colors.surface,
            text: Colors.textPrimary,
            border: Colors.border,
            notification: Colors.red,
          },
        }}
      >
        <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />
        <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen name="AddTarget" component={AddTargetScreen} />
          <Stack.Screen name="TargetDetail" component={TargetDetailScreen} />
          <Stack.Screen name="AddNote" component={AddNoteScreen} />
          <Stack.Screen name="AddFinding" component={AddFindingScreen} />
          <Stack.Screen name="AIResult" component={AIResultScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="GlobalSearch" component={GlobalSearchScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
