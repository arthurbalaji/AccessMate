const express = require('express');
const router = express.Router();

// In-memory storage for development (replace with database in production)
const userPreferencesStore = new Map();

/**
 * User Preferences endpoint
 * Manages user accessibility preferences
 */

// Get user preferences
router.get('/:userId', (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    const preferences = userPreferencesStore.get(userId) || getDefaultPreferences(userId);

    res.json({
      success: true,
      data: preferences
    });

  } catch (error) {
    console.error('Error loading user preferences:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load user preferences',
      message: error.message
    });
  }
});

// Save user preferences
router.post('/', (req, res) => {
  try {
    const { action, userId, preferences } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    if (action === 'set') {
      if (!preferences) {
        return res.status(400).json({
          success: false,
          error: 'Preferences data is required'
        });
      }

      // Get existing preferences or default
      const existingPreferences = userPreferencesStore.get(userId) || getDefaultPreferences(userId);
      
      // Merge with new preferences
      const updatedPreferences = {
        ...existingPreferences,
        ...preferences,
        user_id: userId,
        updated_at: new Date().toISOString()
      };

      // Validate preferences
      const validationError = validatePreferences(updatedPreferences);
      if (validationError) {
        return res.status(400).json({
          success: false,
          error: validationError
        });
      }

      // Save preferences
      userPreferencesStore.set(userId, updatedPreferences);

      res.json({
        success: true,
        data: updatedPreferences
      });

    } else if (action === 'get') {
      const preferences = userPreferencesStore.get(userId) || getDefaultPreferences(userId);
      res.json({
        success: true,
        data: preferences
      });

    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid action. Use "get" or "set"'
      });
    }

  } catch (error) {
    console.error('Error saving user preferences:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save user preferences',
      message: error.message
    });
  }
});

// Delete user preferences
router.delete('/:userId', (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    const deleted = userPreferencesStore.delete(userId);

    res.json({
      success: true,
      data: {
        deleted: deleted,
        message: deleted ? 'Preferences deleted successfully' : 'No preferences found for user'
      }
    });

  } catch (error) {
    console.error('Error deleting user preferences:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete user preferences',
      message: error.message
    });
  }
});

// Get all users (for admin purposes)
router.get('/', (req, res) => {
  try {
    const allPreferences = Array.from(userPreferencesStore.entries()).map(([userId, prefs]) => ({
      userId,
      preferences: prefs
    }));

    res.json({
      success: true,
      data: {
        users: allPreferences,
        count: allPreferences.length
      }
    });

  } catch (error) {
    console.error('Error fetching all preferences:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user preferences',
      message: error.message
    });
  }
});

/**
 * Helper function to get default preferences
 */
function getDefaultPreferences(userId) {
  return {
    user_id: userId,
    display_mode: 'both',
    voice_enabled: true,
    enlarged_content: false,
    voice_speed: 1.0,
    gesture_sensitivity: 0.8,
    high_contrast: false,
    font_size: 'medium',
    audio_descriptions: true,
    keyboard_navigation: true,
    screen_reader_mode: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

/**
 * Helper function to validate preferences
 */
function validatePreferences(preferences) {
  const validDisplayModes = ['visual', 'audio', 'both'];
  const validFontSizes = ['small', 'medium', 'large', 'extra-large'];

  if (preferences.display_mode && !validDisplayModes.includes(preferences.display_mode)) {
    return `Invalid display_mode. Must be one of: ${validDisplayModes.join(', ')}`;
  }

  if (preferences.voice_speed && (preferences.voice_speed < 0.5 || preferences.voice_speed > 3.0)) {
    return 'Voice speed must be between 0.5 and 3.0';
  }

  if (preferences.gesture_sensitivity && (preferences.gesture_sensitivity < 0.1 || preferences.gesture_sensitivity > 1.0)) {
    return 'Gesture sensitivity must be between 0.1 and 1.0';
  }

  if (preferences.font_size && !validFontSizes.includes(preferences.font_size)) {
    return `Invalid font_size. Must be one of: ${validFontSizes.join(', ')}`;
  }

  return null;
}

module.exports = router;