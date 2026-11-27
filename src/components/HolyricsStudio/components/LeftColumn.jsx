import React from 'react';
import styles from './LeftColumn.module.css';
import { Search, List, Mic, MessageSquare, Trash2, Edit2, Play, Plus } from 'lucide-react';

export function LeftColumn({
  activeTab,
  setActiveTab,
  setlist,
  searchTerm,
  setSearchTerm,
  songs,
  communications,
  addToSetlist,
  handleGoLive,
  selectedSongId,
  handleSelectSong,
  removeFromSetlist,
  presentingItemId,
  deleteCommunication,
  editCommunication,
}) {

  const renderList = () => {
    switch (activeTab) {
      case 'setlist':
        return (
          <ul className={styles.itemList}>
            {setlist.map((item, index) => (
              <li
                key={item.id}
                className={`${styles.itemCard} ${item.id === presentingItemId ? styles.presenting : ''}`}
                onClick={() => handleGoLive(item)}
              >
                <span className={styles.badge}>{index + 1}</span>
                <div className={styles.itemMain}>
                    <span className={styles.itemTitle}>{item.title}</span>
                </div>
                <div className={styles.actionGroup}>
                  <button onClick={(e) => { e.stopPropagation(); handleSelectSong(item); }} title="Edit Song" className={styles.iconBtn}>
                    <Edit2 size={16} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); removeFromSetlist(item.id); }} title="Remove from Setlist" className={`${styles.iconBtn} ${styles.danger}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        );
      case 'library':
        return (
          <ul className={styles.itemList}>
            {songs.map((song) => (
              <li key={song.id} className={styles.itemCard}>
                <div className={styles.itemMain} onClick={() => handleSelectSong(song)}>
                    <span className={styles.itemTitle}>{song.title}</span>
                </div>
                <div className={styles.actionGroup}>
                    <button onClick={() => addToSetlist(song)} title="Add to Setlist" className={`${styles.iconBtn} ${styles.primary}`}>
                        <Plus size={16} />
                    </button>
                </div>
              </li>
            ))}
          </ul>
        );
        case 'communications':
        return (
          <ul className={styles.itemList}>
            {(communications || []).map((comm) => (
              <li key={comm.id} className={styles.itemCard}>
                 <div className={styles.itemMain}>
                    <span className={styles.itemTitle}>{comm.title || comm.mode}</span>
                </div>
                <div className={styles.actionGroup}>
                  <button onClick={() => handleGoLive(comm)} title="Send Live" className={`${styles.iconBtn} ${styles.primary}`}>
                    <Play size={16} />
                  </button>
                  <button onClick={() => editCommunication(comm)} title="Edit Communication" className={styles.iconBtn}>
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => deleteCommunication(comm.id)} title="Delete Communication" className={`${styles.iconBtn} ${styles.danger}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        );
      default:
        return null;
    }
  };

  return (
    <aside className={styles.leftColumn}>
      <div className={styles.tabContainer}>
        <button onClick={() => setActiveTab('setlist')} className={`${styles.tabBtn} ${activeTab === 'setlist' ? styles.activeTab : ''}`}><List size={16}/> Setlist</button>
        <button onClick={() => setActiveTab('library')} className={`${styles.tabBtn} ${activeTab === 'library' ? styles.activeTab : ''}`}><Mic size={16}/> Songs</button>
        <button onClick={() => setActiveTab('communications')} className={`${styles.tabBtn} ${activeTab === 'communications' ? styles.activeTab : ''}`}><MessageSquare size={16}/> Msgs</button>
      </div>
      <div className={styles.searchBarContainer}>
        <div className={styles.searchInputWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search Songs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>
      <div className={styles.listContainer}>
        {renderList()}
      </div>
    </aside>
  );
}
