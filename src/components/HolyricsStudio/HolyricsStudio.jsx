import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import styles from './HolyricsStudio.module.css';

import { Header } from './components/Header';
import { LeftColumn } from './components/LeftColumn';
import { Editor } from './components/Editor';
import { BibleEditor } from './components/BibleEditor';
import { Presenter } from './components/Presenter';
import DevelopmentWarningModal from './components/DevelopmentWarningModal.jsx';
import CommunicationEditor from './components/CommunicationEditor.jsx';

import { useBroadcastChannel } from './hooks/useBroadcastChannel';
import { useSongManagement } from './hooks/useSongManagement';
import useCommunicationManagement from './hooks/useCommunicationManagement.js';
import { useLivePresentation } from './hooks/useLivePresentation';

const initialDefaultFontSize = Number(localStorage.getItem('holyrics_default_fontSize')) || 48;

export default function HolyricsStudio() {
  // consolidated state for better readability and fewer state updates
  const [uiState, setUiState] = useState({
    visibleColumns: { list: true, editor: true, presenter: true },
    activeTab: 'setlist',
    isModalOpen: false,
    showBibleEditor: false,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [setlist, setSetlist] = useState([]);
  const [editingCommunication, setEditingCommunication] = useState(null);
  const displayWindows = useRef({});

  // useEffect for modal visibility, runs only once
  useEffect(() => {
    const hasSeenModal = sessionStorage.getItem('holyricsStudioModalSeen');
    if (!hasSeenModal) {
      setUiState(prev => ({ ...prev, isModalOpen: true }));
      sessionStorage.setItem('holyricsStudioModalSeen', 'true');
    }
  }, []);

  const postMessage = useBroadcastChannel('pefak56_holyrics_channel');

  const songManagement = useSongManagement();
  const communicationManagement = useCommunicationManagement();
  const livePresentation = useLivePresentation(postMessage, { fontSize: initialDefaultFontSize });

  const handleSetDefaultFontSize = useCallback((size) => {
    localStorage.setItem('holyrics_default_fontSize', size);
    livePresentation.setLiveFontSize(size);
  }, [livePresentation.setLiveFontSize]);

  const addToSetlist = useCallback((item) => {
    setSetlist((prev) => prev.some((s) => s.id === item.id) ? prev : [...prev, item]);
    setUiState(prev => ({ ...prev, activeTab: 'setlist' }));
  }, []);

  const removeFromSetlist = useCallback((itemId) => {
    setSetlist((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  const handleSaveChanges = useCallback(() => {
    songManagement.saveChanges(setlist, setSetlist);
    songManagement.setSelectedSongId(null);
  }, [songManagement, setlist]);

  const handleCloseEditor = useCallback(() => {
    songManagement.setSelectedSongId(null);
  }, [songManagement]);

  const toggleDisplayWindow = useCallback(async (route, name) => {
    const windowRef = displayWindows.current[name];
    if (windowRef && !windowRef.closed) {
      windowRef.close();
      displayWindows.current[name] = null;
    } else {
      let features = `width=${window.screen.width},height=${window.screen.height},scrollbars=no,status=no,toolbar=no,location=no,menubar=no`;
      if ('getScreenDetails' in window) {
        try {
          const screenDetails = await window.getScreenDetails();
          const secondaryScreen = screenDetails.screens.find(s => !s.isPrimary);
          if (secondaryScreen) {
            features = `left=${secondaryScreen.availLeft},top=${secondaryScreen.availTop},width=${secondaryScreen.width},height=${secondaryScreen.height},scrollbars=no,status=no,toolbar=no,location=no,menubar=no`;
          }
        } catch (err) {
          console.error("Could not get screen details:", err);
        }
      }
      displayWindows.current[name] = window.open(route, name, features);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'F7') {
        event.preventDefault();
        toggleDisplayWindow('/presenter/main', 'main');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleDisplayWindow]);

  const handleSectionSelect = useCallback((sectionId) => {
    const sectionIndex = livePresentation.parsedSections.findIndex(s => s.id === sectionId);
    if (sectionIndex > -1) {
      livePresentation.setActiveSectionIdx(sectionIndex);
    }
  }, [livePresentation.parsedSections, livePresentation.setActiveSectionIdx]);

  const handlePrev = useCallback(() => {
    if (livePresentation.activeSectionIdx > 0) {
      livePresentation.setActiveSectionIdx(livePresentation.activeSectionIdx - 1);
    }
  }, [livePresentation.activeSectionIdx, livePresentation.setActiveSectionIdx]);

  const handleNext = useCallback(() => {
    if (livePresentation.parsedSections && livePresentation.activeSectionIdx < livePresentation.parsedSections.length - 1) {
      livePresentation.setActiveSectionIdx(livePresentation.activeSectionIdx + 1);
    }
  }, [livePresentation.activeSectionIdx, livePresentation.parsedSections, livePresentation.setActiveSectionIdx]);

  const handleCommunicationSave = (data) => {
    if (editingCommunication) {
      communicationManagement.updateCommunication(editingCommunication.id, data);
    } else {
      communicationManagement.addCommunication(data);
    }
    postMessage(data);
  };

  const openCommunicationEditor = (mode, communication = null) => {
    setEditingCommunication(communication ? { ...communication, mode } : { mode });
  };

  const handleVerseSelect = (verse) => {
    livePresentation.handleGoLive(verse);
  };
  
  const selectedSong = useMemo(() => songManagement.songs.find(s => s.id === songManagement.selectedSongId), [songManagement.songs, songManagement.selectedSongId]);

  return (
    <div className={styles.studioContainer}>
      <DevelopmentWarningModal isOpen={uiState.isModalOpen} onClose={() => setUiState(prev => ({...prev, isModalOpen: false}))} />
      <Header
        visibleColumns={uiState.visibleColumns}
        setVisibleColumns={(cols) => setUiState(prev => ({ ...prev, visibleColumns: cols }))}
        addSong={songManagement.addSong}
        openDisplayWindow={toggleDisplayWindow}
        openCommunicationEditor={openCommunicationEditor}
        toggleBibleEditor={() => setUiState(prev => ({...prev, showBibleEditor: !prev.showBibleEditor}))}
      />

      {editingCommunication && (
        <CommunicationEditor
          initialData={editingCommunication}
          onSave={handleCommunicationSave}
          onClose={() => setEditingCommunication(null)}
        />
      )}

      <div className={styles.studioLayout}>
        {uiState.visibleColumns.list && (
          <LeftColumn
            activeTab={uiState.activeTab} setActiveTab={(tab) => setUiState(prev => ({...prev, activeTab: tab}))}
            setlist={setlist}
            searchTerm={searchTerm} setSearchTerm={setSearchTerm}
            songs={songManagement.songs}
            communications={communicationManagement.communications}
            addToSetlist={addToSetlist}
            handleGoLive={livePresentation.handleGoLive}
            selectedSongId={songManagement.selectedSongId}
            handleSelectSong={songManagement.handleSelectSong}
            removeFromSetlist={removeFromSetlist}
            presentingItemId={livePresentation.presentingItem?.id}
            deleteCommunication={communicationManagement.deleteCommunication}
            editCommunication={(comm) => openCommunicationEditor(comm.mode, comm)}
          />
        )}

        {uiState.showBibleEditor && 
          <BibleEditor onVerseSelect={handleVerseSelect} />
        }

        {uiState.visibleColumns.editor && !uiState.showBibleEditor && (
          <Editor
            selectedItem={selectedSong}
            editedTitle={songManagement.editedTitle} setEditedTitle={songManagement.setEditedTitle}
            editedKey={songManagement.editedKey} setEditedKey={songManagement.setEditedKey}
            editedContent={songManagement.editedContent} setEditedContent={songManagement.setEditedContent}
            liveFontFamily={livePresentation.liveFontFamily} setLiveFontFamily={livePresentation.setLiveFontFamily}
            liveFontSize={livePresentation.liveFontSize} setLiveFontSize={livePresentation.setLiveFontSize}
            liveFontColor={livePresentation.liveFontColor} setLiveFontColor={livePresentation.setLiveFontColor}
            isFitText={livePresentation.isFitText} setIsFitText={livePresentation.setIsFitText}
            transition={livePresentation.transition} setTransition={livePresentation.setTransition} 
            slideDirection={livePresentation.slideDirection} setSlideDirection={livePresentation.setSlideDirection} 
            saveChanges={handleSaveChanges}
            isSaved={songManagement.isSaved}
            setDefaultFontSize={handleSetDefaultFontSize}
            handleClose={handleCloseEditor} 
          />
        )}

        {uiState.visibleColumns.presenter && (
          <Presenter
            liveObject={livePresentation.presentingItem}
            isLive={!!livePresentation.presentingItem}
            isBlackout={livePresentation.isBlackout}
            setIsBlackout={livePresentation.setIsBlackout}
            isClearText={livePresentation.isClearText}
            sections={livePresentation.parsedSections}
            activeSection={livePresentation.parsedSections[livePresentation.activeSectionIdx]?.id}
            handleSectionSelect={handleSectionSelect}
            handlePrev={handlePrev}
            handleNext={handleNext}
            styleSettings={{ ...livePresentation.styleSettings }} 
          />
        )}
      </div>
    </div>
  );
}