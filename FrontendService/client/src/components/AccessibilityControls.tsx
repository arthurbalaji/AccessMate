import React, { useState } from 'react';
import {
  Box,
  IconButton,
  Drawer,
  Typography,
  Slider,
  FormControlLabel,
  Switch,
  Button,
  RadioGroup,
  Radio,
  Divider,
  Paper,
  Tooltip
} from '@mui/material';
import {
  Accessibility,
  TextIncrease,
  TextDecrease,
  Contrast,
  VolumeUp,
  Settings,
  RestartAlt
} from '@mui/icons-material';
import { AccessibilityEnhancements } from '../types';

interface AccessibilityControlsProps {
  settings: AccessibilityEnhancements;
  onUpdateSetting: (key: keyof AccessibilityEnhancements, value: any) => void;
}

const AccessibilityControls: React.FC<AccessibilityControlsProps> = ({
  settings,
  onUpdateSetting
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleFontSizeChange = (event: Event, newValue: number | number[]) => {
    onUpdateSetting('fontSize', newValue as number);
  };

  const handleContrastChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onUpdateSetting('contrast', event.target.value);
  };

  const increaseFontSize = () => {
    onUpdateSetting('fontSize', Math.min(settings.fontSize + 2, 32));
  };

  const decreaseFontSize = () => {
    onUpdateSetting('fontSize', Math.max(settings.fontSize - 2, 12));
  };

  const resetSettings = () => {
    onUpdateSetting('fontSize', 16);
    onUpdateSetting('contrast', 'normal');
    onUpdateSetting('focusIndicator', true);
    onUpdateSetting('reduceMotion', false);
    onUpdateSetting('screenReader', false);
  };

  return (
    <>
      {/* Quick Access Controls */}
      <Box
        sx={{
          position: 'fixed',
          top: '50%',
          right: 0,
          transform: 'translateY(-50%)',
          zIndex: 1200,
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'background.paper',
          borderRadius: '8px 0 0 8px',
          boxShadow: 3,
        }}
      >
        <Tooltip title="Accessibility Settings" placement="left">
          <IconButton
            onClick={() => setDrawerOpen(true)}
            size="large"
            sx={{
              borderRadius: '8px 0 0 0',
              backgroundColor: 'primary.main',
              color: 'primary.contrastText',
              '&:hover': {
                backgroundColor: 'primary.dark',
              },
            }}
          >
            <Accessibility />
          </IconButton>
        </Tooltip>

        <Tooltip title="Increase Font Size" placement="left">
          <IconButton onClick={increaseFontSize} size="large">
            <TextIncrease />
          </IconButton>
        </Tooltip>

        <Tooltip title="Decrease Font Size" placement="left">
          <IconButton onClick={decreaseFontSize} size="large">
            <TextDecrease />
          </IconButton>
        </Tooltip>

        <Tooltip title="Toggle High Contrast" placement="left">
          <IconButton
            onClick={() => onUpdateSetting('contrast', settings.contrast === 'high' ? 'normal' : 'high')}
            size="large"
            sx={{
              borderRadius: '0 0 0 8px',
              backgroundColor: settings.contrast === 'high' ? 'warning.main' : 'inherit',
              color: settings.contrast === 'high' ? 'warning.contrastText' : 'inherit',
            }}
          >
            <Contrast />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Settings Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: { width: 350, padding: 2 }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Accessibility sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Accessibility Settings
          </Typography>
        </Box>

        {/* Font Size Control */}
        <Paper sx={{ padding: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Font Size
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <IconButton onClick={decreaseFontSize} size="small">
              <TextDecrease />
            </IconButton>
            
            <Box sx={{ flex: 1 }}>
              <Slider
                value={settings.fontSize}
                onChange={handleFontSizeChange}
                min={12}
                max={32}
                step={2}
                marks
                valueLabelDisplay="auto"
                valueLabelFormat={(value) => `${value}px`}
              />
            </Box>
            
            <IconButton onClick={increaseFontSize} size="small">
              <TextIncrease />
            </IconButton>
          </Box>

          <Typography variant="body2" color="text.secondary" align="center">
            Current size: {settings.fontSize}px
          </Typography>
        </Paper>

        {/* Contrast Settings */}
        <Paper sx={{ padding: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Display Contrast
          </Typography>
          
          <RadioGroup
            value={settings.contrast}
            onChange={handleContrastChange}
          >
            <FormControlLabel
              value="normal"
              control={<Radio />}
              label="Normal Contrast"
            />
            <FormControlLabel
              value="high"
              control={<Radio />}
              label="High Contrast"
            />
            <FormControlLabel
              value="inverted"
              control={<Radio />}
              label="Inverted Colors"
            />
          </RadioGroup>
        </Paper>

        {/* Additional Settings */}
        <Paper sx={{ padding: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Additional Options
          </Typography>
          
          <FormControlLabel
            control={
              <Switch
                checked={settings.focusIndicator}
                onChange={(e) => onUpdateSetting('focusIndicator', e.target.checked)}
              />
            }
            label="Enhanced Focus Indicators"
            sx={{ display: 'block', mb: 1 }}
          />
          
          <FormControlLabel
            control={
              <Switch
                checked={settings.reduceMotion}
                onChange={(e) => onUpdateSetting('reduceMotion', e.target.checked)}
              />
            }
            label="Reduce Motion"
            sx={{ display: 'block', mb: 1 }}
          />
          
          <FormControlLabel
            control={
              <Switch
                checked={settings.screenReader}
                onChange={(e) => onUpdateSetting('screenReader', e.target.checked)}
              />
            }
            label="Screen Reader Mode"
            sx={{ display: 'block' }}
          />
        </Paper>

        <Divider sx={{ my: 2 }} />

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={resetSettings}
            fullWidth
          >
            Reset to Default
          </Button>
          
          <Button
            variant="contained"
            onClick={() => setDrawerOpen(false)}
            fullWidth
          >
            Done
          </Button>
        </Box>

        {/* Keyboard Shortcuts */}
        <Paper sx={{ padding: 2, mt: 2, backgroundColor: 'grey.50' }}>
          <Typography variant="subtitle2" gutterBottom>
            Keyboard Shortcuts
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>Ctrl + Plus:</strong> Increase font size
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>Ctrl + Minus:</strong> Decrease font size
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>Ctrl + Shift + A:</strong> Activate voice control
          </Typography>
          
          <Typography variant="body2">
            <strong>Tab:</strong> Navigate between elements
          </Typography>
        </Paper>
      </Drawer>
    </>
  );
};

export default AccessibilityControls;