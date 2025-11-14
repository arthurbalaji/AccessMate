import React from 'react';
import { Alert, AlertTitle, Box, Chip } from '@mui/material';
import { Info as InfoIcon } from '@mui/icons-material';

interface FallbackNoticeProps {
  show: boolean;
  message?: string;
}

const FallbackNotice: React.FC<FallbackNoticeProps> = ({ 
  show, 
  message = "Running in compatibility mode. Full features will be available once backend services are connected." 
}) => {
  if (!show) return null;

  return (
    <Box sx={{ mb: 2 }}>
      <Alert 
        severity="info" 
        icon={<InfoIcon />}
        sx={{ 
          backgroundColor: '#e3f2fd',
          borderColor: '#2196f3',
          '& .MuiAlert-message': {
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }
        }}
      >
        <Chip 
          label="Compatibility Mode" 
          size="small" 
          color="primary" 
          sx={{ mr: 1 }}
        />
        <AlertTitle sx={{ mb: 0, fontSize: '0.875rem' }}>
          {message}
        </AlertTitle>
      </Alert>
    </Box>
  );
};

export default FallbackNotice;