const express = require('express');
const router = express.Router();

/**
 * Form Automation endpoint
 * Handles voice-controlled form filling and automation
 */

// Process form automation request
router.post('/', async (req, res) => {
  try {
    const { action, formData, targetUrl, voiceCommand } = req.body;

    if (!action) {
      return res.status(400).json({
        success: false,
        error: 'Action parameter is required'
      });
    }

    switch (action) {
      case 'analyze_form':
        if (!formData) {
          return res.status(400).json({
            success: false,
            error: 'Form data is required for analysis'
          });
        }
        
        const analysis = analyzeForm(formData);
        res.json({
          success: true,
          data: analysis
        });
        break;

      case 'fill_form':
        if (!formData || !voiceCommand) {
          return res.status(400).json({
            success: false,
            error: 'Form data and voice command are required'
          });
        }

        const fillResult = processVoiceFormFill(formData, voiceCommand);
        res.json({
          success: true,
          data: fillResult
        });
        break;

      case 'validate_form':
        if (!formData) {
          return res.status(400).json({
            success: false,
            error: 'Form data is required for validation'
          });
        }

        const validation = validateFormData(formData);
        res.json({
          success: true,
          data: validation
        });
        break;

      case 'generate_instructions':
        if (!formData) {
          return res.status(400).json({
            success: false,
            error: 'Form data is required to generate instructions'
          });
        }

        const instructions = generateAccessibilityInstructions(formData);
        res.json({
          success: true,
          data: instructions
        });
        break;

      default:
        res.status(400).json({
          success: false,
          error: 'Invalid action. Supported actions: analyze_form, fill_form, validate_form, generate_instructions'
        });
    }

  } catch (error) {
    console.error('Form Automation Error:', error);
    res.status(500).json({
      success: false,
      error: 'Form automation request failed',
      message: error.message
    });
  }
});

// Get form automation capabilities
router.get('/capabilities', (req, res) => {
  res.json({
    success: true,
    data: {
      supportedActions: ['analyze_form', 'fill_form', 'validate_form', 'generate_instructions'],
      supportedInputTypes: ['text', 'email', 'password', 'number', 'tel', 'url', 'search', 'textarea', 'select', 'radio', 'checkbox'],
      voiceCommands: [
        'fill name field',
        'enter email address',
        'select option',
        'check checkbox',
        'submit form',
        'clear form',
        'next field',
        'previous field'
      ]
    }
  });
});

/**
 * Analyze form structure and accessibility
 */
function analyzeForm(formData) {
  const analysis = {
    totalFields: 0,
    requiredFields: 0,
    fieldTypes: {},
    accessibilityScore: 0,
    issues: [],
    recommendations: []
  };

  if (!formData.inputs || !Array.isArray(formData.inputs)) {
    analysis.issues.push('No form inputs found');
    return analysis;
  }

  analysis.totalFields = formData.inputs.length;

  formData.inputs.forEach(input => {
    // Count field types
    const type = input.type || 'text';
    analysis.fieldTypes[type] = (analysis.fieldTypes[type] || 0) + 1;

    // Count required fields
    if (input.required) {
      analysis.requiredFields++;
    }

    // Check for accessibility issues
    if (!input.label && !input.placeholder) {
      analysis.issues.push(`Field "${input.name || input.id || 'unknown'}" has no label or placeholder`);
    }

    if (!input.id && !input.name) {
      analysis.issues.push('Field has no id or name attribute');
    }
  });

  // Calculate accessibility score
  let score = 100;
  score -= analysis.issues.length * 10;
  score = Math.max(0, Math.min(100, score));
  analysis.accessibilityScore = score;

  // Generate recommendations
  if (analysis.issues.length > 0) {
    analysis.recommendations.push('Add proper labels to all form fields');
    analysis.recommendations.push('Ensure all fields have unique id attributes');
    analysis.recommendations.push('Provide clear instructions for required fields');
  }

  return analysis;
}

/**
 * Process voice command for form filling
 */
function processVoiceFormFill(formData, voiceCommand) {
  const command = voiceCommand.toLowerCase().trim();
  const result = {
    understood: false,
    action: null,
    target: null,
    value: null,
    instructions: []
  };

  // Parse common voice commands
  if (command.includes('fill') || command.includes('enter')) {
    result.action = 'fill';
    result.understood = true;

    // Extract field type or name
    if (command.includes('name')) {
      result.target = 'name';
      result.instructions.push('Focus on the name field and enter your full name');
    } else if (command.includes('email')) {
      result.target = 'email';
      result.instructions.push('Focus on the email field and enter your email address');
    } else if (command.includes('password')) {
      result.target = 'password';
      result.instructions.push('Focus on the password field and enter your password');
    } else if (command.includes('phone')) {
      result.target = 'tel';
      result.instructions.push('Focus on the phone number field');
    }
  } else if (command.includes('select') || command.includes('choose')) {
    result.action = 'select';
    result.understood = true;
    result.instructions.push('Navigate to the dropdown or selection field');
  } else if (command.includes('check') || command.includes('tick')) {
    result.action = 'check';
    result.understood = true;
    result.instructions.push('Toggle the checkbox');
  } else if (command.includes('submit') || command.includes('send')) {
    result.action = 'submit';
    result.understood = true;
    result.instructions.push('Submit the form');
  } else if (command.includes('clear') || command.includes('reset')) {
    result.action = 'clear';
    result.understood = true;
    result.instructions.push('Clear all form fields');
  }

  if (!result.understood) {
    result.instructions.push('Command not recognized. Try saying "fill name field", "enter email", or "submit form"');
  }

  return result;
}

/**
 * Validate form data for completeness and correctness
 */
function validateFormData(formData) {
  const validation = {
    isValid: true,
    errors: [],
    warnings: [],
    completedFields: 0,
    totalFields: 0
  };

  if (!formData.inputs || !Array.isArray(formData.inputs)) {
    validation.isValid = false;
    validation.errors.push('No form inputs provided');
    return validation;
  }

  validation.totalFields = formData.inputs.length;

  formData.inputs.forEach(input => {
    const fieldName = input.label || input.name || input.id || 'Unknown field';

    // Check if required fields are filled
    if (input.required && (!input.value || input.value.trim() === '')) {
      validation.isValid = false;
      validation.errors.push(`Required field "${fieldName}" is empty`);
    } else if (input.value && input.value.trim() !== '') {
      validation.completedFields++;
    }

    // Validate email fields
    if (input.type === 'email' && input.value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(input.value)) {
        validation.isValid = false;
        validation.errors.push(`Invalid email format in "${fieldName}"`);
      }
    }

    // Validate phone fields
    if (input.type === 'tel' && input.value) {
      const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
      if (!phoneRegex.test(input.value)) {
        validation.warnings.push(`Phone number format may be invalid in "${fieldName}"`);
      }
    }

    // Check for accessibility attributes
    if (!input.label && !input.placeholder) {
      validation.warnings.push(`Field "${fieldName}" lacks proper labeling`);
    }
  });

  return validation;
}

/**
 * Generate accessibility instructions for form navigation
 */
function generateAccessibilityInstructions(formData) {
  const instructions = {
    overview: '',
    fieldByField: [],
    keyboardNavigation: [],
    voiceCommands: [],
    screenReaderTips: []
  };

  const fieldCount = formData.inputs ? formData.inputs.length : 0;
  const requiredCount = formData.inputs ? formData.inputs.filter(input => input.required).length : 0;

  instructions.overview = `This form contains ${fieldCount} fields, with ${requiredCount} required fields. Use Tab to navigate between fields, Space to select checkboxes, and Enter to submit.`;

  // Generate field-by-field instructions
  if (formData.inputs) {
    formData.inputs.forEach((input, index) => {
      const fieldName = input.label || input.placeholder || input.name || `Field ${index + 1}`;
      const isRequired = input.required ? ' (required)' : '';
      const fieldType = input.type || 'text';

      let instruction = `${index + 1}. ${fieldName}${isRequired} - ${fieldType} field`;
      
      if (input.placeholder) {
        instruction += `. Placeholder: "${input.placeholder}"`;
      }

      instructions.fieldByField.push(instruction);
    });
  }

  // Keyboard navigation tips
  instructions.keyboardNavigation = [
    'Use Tab to move to the next field',
    'Use Shift+Tab to move to the previous field',
    'Use Space to toggle checkboxes and radio buttons',
    'Use Arrow keys to select options in dropdown menus',
    'Use Enter to submit the form or activate buttons'
  ];

  // Voice command examples
  instructions.voiceCommands = [
    'Say "fill name field" to focus on name input',
    'Say "enter email" to focus on email field',
    'Say "select option" for dropdown menus',
    'Say "check box" to toggle checkboxes',
    'Say "submit form" to submit the form'
  ];

  // Screen reader tips
  instructions.screenReaderTips = [
    'Navigate by form fields using F key in NVDA/JAWS',
    'Use forms mode (Enter) for better form interaction',
    'Listen for "required" announcements on mandatory fields',
    'Use Ctrl+Home to return to the beginning of the form'
  ];

  return instructions;
}

module.exports = router;