import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  CircularProgress,
  Chip,
  IconButton,
  Alert,
  Divider
} from '@mui/material';
import {
  Search,
  ArrowBack,
  VolumeUp,
  OpenInNew,
  FilterList,
  Accessibility
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import googleSearchService from '../services/googleSearch';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { SearchResult } from '../types';

interface SearchInterfaceProps {
  initialQuery?: string;
  onSearch?: (query: string) => void;
  onNavigateToSite?: (url: string) => void;
  onBack?: () => void;
  onResultsChange?: (results: SearchResult[]) => void;
}

const SearchInterface: React.FC<SearchInterfaceProps> = ({
  initialQuery = '',
  onSearch,
  onNavigateToSite,
  onBack,
  onResultsChange
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [searchType, setSearchType] = useState<'general' | 'accessible'>('general');
  const [hasSearched, setHasSearched] = useState(false);

  const speech = useTextToSpeech();

  useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSearch = async (searchQuery?: string) => {
    const queryToSearch = searchQuery || query;
    if (!queryToSearch.trim()) return;

    setLoading(true);
    setError('');
    setHasSearched(true);

    try {
      let searchResults: SearchResult[];
      
      if (searchType === 'accessible') {
        searchResults = await googleSearchService.searchAccessible(queryToSearch);
      } else {
        searchResults = await googleSearchService.search(queryToSearch);
      }

      setResults(searchResults);
      onSearch?.(queryToSearch);
      onResultsChange?.(searchResults);

      // Announce results
      const resultsText = googleSearchService.formatForVoice(searchResults);
      speech.speak(resultsText);

    } catch (err: any) {
      setError(err.message || 'Search failed');
      speech.announceError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResultClick = (result: SearchResult, index: number) => {
    console.log(`🎯 SearchInterface: Opening result ${index + 1}: ${result.title} - ${result.link}`);
    speech.announceNavigation(result.title, `Opening ${result.title} in web viewer`);
    onNavigateToSite?.(result.link);
  };

  const handleVoiceResultSelection = (index: number) => {
    if (index >= 0 && index < results.length) {
      console.log(`🎤 Voice-triggered result selection: ${index + 1}`);
      handleResultClick(results[index], index);
    }
  };

  const handleReadResult = (result: SearchResult) => {
    const text = `${result.title}. ${result.snippet}. From ${result.displayLink}.`;
    speech.speak(text);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <Box sx={{ maxWidth: 1000, margin: '0 auto', padding: 2 }}>
      {/* Header */}
      {onBack && (
        <Box sx={{ mb: 2 }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={onBack}
            variant="outlined"
          >
            Back to Home
          </Button>
        </Box>
      )}

      {/* Search Controls */}
      <Paper sx={{ padding: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Voice-Controlled Web Search
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
          <TextField
            fullWidth
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter your search query or use voice commands..."
            variant="outlined"
            disabled={loading}
            InputProps={{
              'aria-label': 'Search query input',
            }}
          />
          
          <Button
            variant="contained"
            onClick={() => handleSearch()}
            disabled={loading || !query.trim()}
            startIcon={loading ? <CircularProgress size={20} /> : <Search />}
            sx={{ minWidth: 120 }}
          >
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </Box>

        {/* Search Type Toggle */}
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Chip
            label="General Search"
            onClick={() => setSearchType('general')}
            color={searchType === 'general' ? 'primary' : 'default'}
            variant={searchType === 'general' ? 'filled' : 'outlined'}
          />
          <Chip
            label="Accessible Sites Only"
            onClick={() => setSearchType('accessible')}
            color={searchType === 'accessible' ? 'primary' : 'default'}
            variant={searchType === 'accessible' ? 'filled' : 'outlined'}
            icon={<Accessibility />}
          />
        </Box>

        {/* Voice Commands Help */}
        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2">
            <strong>Voice Commands:</strong> Say "search for [topic]" or "find [topic]" to search.
            Say the number of any result to open it (e.g., "open result 1").
          </Typography>
        </Alert>
      </Paper>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Results */}
      {hasSearched && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Paper sx={{ overflow: 'hidden' }}>
            <Box sx={{ padding: 2, backgroundColor: 'primary.light' }}>
              <Typography variant="h6" color="primary.contrastText">
                Search Results
                {results.length > 0 && (
                  <Chip
                    label={`${results.length} results`}
                    size="small"
                    sx={{ ml: 2 }}
                  />
                )}
              </Typography>
            </Box>
            
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', padding: 4 }}>
                <CircularProgress />
              </Box>
            ) : results.length === 0 ? (
              <Box sx={{ padding: 4, textAlign: 'center' }}>
                <Typography variant="body1" color="text.secondary">
                  {hasSearched ? 'No results found. Try a different search term.' : 'Enter a search query to get started.'}
                </Typography>
              </Box>
            ) : (
              <List>
                {results.map((result, index) => (
                  <React.Fragment key={index}>
                    <ListItem
                      sx={{
                        display: 'block',
                        padding: 0,
                        '&:hover': {
                          backgroundColor: 'action.hover',
                        },
                      }}
                    >
                      <ListItemButton
                        onClick={() => handleResultClick(result, index)}
                        sx={{ padding: 2 }}
                        aria-label={`Search result ${index + 1}: ${result.title}`}
                      >
                        <Box sx={{ width: '100%' }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                            <Chip
                              label={`${index + 1}`}
                              size="small"
                              color="primary"
                              sx={{ mr: 1, minWidth: 24 }}
                            />
                            <Typography
                              variant="h6"
                              sx={{
                                color: 'primary.main',
                                fontSize: '1.1rem',
                                fontWeight: 600,
                                textDecoration: 'underline',
                                flex: 1,
                                mr: 2
                              }}
                            >
                              {index + 1}. {result.title}
                            </Typography>
                            
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReadResult(result);
                                }}
                                aria-label={`Read result ${index + 1}`}
                              >
                                <VolumeUp />
                              </IconButton>
                              
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.open(result.link, '_blank');
                                }}
                                aria-label={`Open result ${index + 1} in new tab`}
                              >
                                <OpenInNew />
                              </IconButton>
                            </Box>
                          </Box>
                          
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mb: 1 }}
                          >
                            {result.displayLink}
                          </Typography>
                          
                          <Typography
                            variant="body2"
                            sx={{
                              lineHeight: 1.4,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }}
                          >
                            {result.snippet}
                          </Typography>
                        </Box>
                      </ListItemButton>
                    </ListItem>
                    
                    {index < results.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>
        </motion.div>
      )}
    </Box>
  );
};

export default SearchInterface;