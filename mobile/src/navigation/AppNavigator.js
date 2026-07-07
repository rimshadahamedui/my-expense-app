import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import HomeScreen from '../screens/HomeScreen';
import TimelineScreen from '../screens/TimelineScreen';
import AddExpenseScreen from '../screens/AddExpenseScreen';
import CategoriesScreen from '../screens/CategoriesScreen';
import BudgetScreen from '../screens/BudgetScreen';
import ExpenseCalculatorScreen from '../screens/ExpenseCalculatorScreen';
import StatisticsScreen from '../screens/StatisticsScreen';
import SavingsScreen from '../screens/SavingsScreen';
import { useTheme } from '../theme/ThemeContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ActivityStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="TimelineMain"
        component={TimelineScreen}
        options={{ headerShown: false, title: 'Timeline' }}
      />
      <Stack.Screen
        name="AddExpense"
        component={AddExpenseScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

function HomeStack() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="HomeMain"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddExpense"
        component={AddExpenseScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Budget"
        component={BudgetScreen}
        options={{ headerShown: false, title: 'Income' }}
      />
      <Stack.Screen
        name="Calculator"
        component={ExpenseCalculatorScreen}
        options={{ headerShown: false, title: 'Expense Calculator' }}
      />
    </Stack.Navigator>
  );
}

function ThemedNavigator() {
  const { colors, isDark } = useTheme();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            const icons = {
              Home: focused ? 'home' : 'home-outline',
              Timeline: focused ? 'time' : 'time-outline',
              Savings: focused ? 'wallet' : 'wallet-outline',
              Categories: focused ? 'grid' : 'grid-outline',
              Statistics: focused ? 'stats-chart' : 'stats-chart-outline',
            };
            return <Ionicons name={icons[route.name]} size={size} color={color} />;
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
            paddingTop: 4,
            height: 60,
          },
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text },
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeStack}
          options={{ headerShown: false, title: 'Home' }}
        />
        <Tab.Screen
          name="Timeline"
          component={ActivityStack}
          options={{ headerShown: false, title: 'Timeline' }}
        />
        <Tab.Screen
          name="Savings"
          component={SavingsScreen}
          options={{ headerShown: false, title: 'Savings' }}
        />
        <Tab.Screen
          name="Categories"
          component={CategoriesScreen}
          options={{ headerShown: false, title: 'Categories' }}
        />
        <Tab.Screen
          name="Statistics"
          component={StatisticsScreen}
          options={{ headerShown: false, title: 'Statistics' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function AppNavigator() {
  return <ThemedNavigator />;
}
