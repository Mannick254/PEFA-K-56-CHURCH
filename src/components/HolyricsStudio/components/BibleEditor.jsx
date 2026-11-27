import React, { useState, useCallback, useMemo } from 'react';
import styles from './BibleEditor.module.css';
import { BookOpen, Search, ArrowLeft, ArrowRight } from 'lucide-react';
import { BIBLE_BOOKS } from './BibleBooks.js';
import KJV from '../../../lib/en-kjv.json';

const BIBLE_TRANSLATIONS = {
  'kjv': 'King James Version',
};

const bibles = { 
    kjv: KJV,
};

const FALLBACK_VERSES = [
    { reference: 'John 3:16', text: 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.' },
    { reference: 'Psalm 23:1', text: 'The Lord is my shepherd, I lack nothing.' },
    { reference: 'Philippians 4:13', text: 'I can do all this through him who gives me strength.' },
    { reference: 'Proverbs 3:5-6', text: 'Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight.' },
    { reference: 'Jeremiah 29:11', text: 'For I know the plans I have for you,” declares the Lord, “plans to prosper you and not to harm you, plans to give you hope and a future.' },
];

export function BibleEditor({ onVerseSelect }) {
  const [query, setQuery] = useState('');
  const [translation, setTranslation] = useState('kjv');
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedVerse, setFocusedVerse] = useState(null);
  const [suggestions, setSuggestions] = useState([]);

  const handleQueryChange = (e) => {
    const value = e.target.value;
    setQuery(value);

    if (!value.trim() || value.includes(':')) {
      setSuggestions([]);
      return;
    }

    const inputLower = value.toLowerCase().split(' ')[0];
    if (inputLower.length > 1) {
        const filtered = BIBLE_BOOKS.filter(book => 
            book.toLowerCase().startsWith(inputLower)
        );
        setSuggestions(filtered);
    } else {
        setSuggestions([]);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    const queryParts = query.split(' ');
    const newQuery = suggestion + (queryParts.length > 1 ? ' ' + queryParts.slice(1).join(' ') : ' ');
    setQuery(newQuery);
    setSuggestions([]);
  };

  const handleSearch = useCallback(() => {
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);
    setFocusedVerse(null);
    setSuggestions([]);

    try {
        const bible = bibles[translation];
        const queryLower = query.toLowerCase();
        const [bookQuery, chapterAndVerse] = queryLower.split(/ (\d+.*)/);

        const book = bible.find(b => b.name.toLowerCase().includes(bookQuery));

        if (!book) {
            throw new Error("Book not found");
        }

        const [chapterQuery, verseQuery] = chapterAndVerse.split(':');
        const chapter = book.chapters.find(c => c.chapter === parseInt(chapterQuery));

        if (!chapter) {
            throw new Error("Chapter not found");
        }

        let verses = [];
        if (verseQuery) {
            if (verseQuery.includes('-')) {
                const [start, end] = verseQuery.split('-').map(Number);
                verses = chapter.verses.filter(v => v.verse >= start && v.verse <= end);
            } else {
                verses = [chapter.verses.find(v => v.verse === parseInt(verseQuery))];
            }
        } else {
            verses = chapter.verses;
        }

        if (verses.length === 0 || verses.includes(undefined)) {
            throw new Error("Verse not found");
        }

        const formattedResult = verses.map(v => ({
            reference: `${book.name} ${chapter.chapter}:${v.verse}`,
            text: v.text,
            book_name: book.name,
            chapter: chapter.chapter,
            verse: v.verse,
        }));
        setResults(formattedResult);

    } catch (err) {
        setError(`Search failed: ${err.message}. Displaying fallback verses.`);
        setResults(FALLBACK_VERSES);
    }

    setIsLoading(false);
  }, [query, translation]);

  const handleVerseClick = (verse) => {
    onVerseSelect({
        id: verse.reference,
        ref: verse.reference,
        text: verse.text,
        type: 'bible',
    });
    setFocusedVerse(verse);
  };

  const handleNavigate = useCallback((direction) => {
    if (!focusedVerse) return;

    let { book_name, chapter, verse } = focusedVerse;
    book_name = book_name.trim();
    let currentVerseNum = parseInt(verse, 10);
    let currentChapterNum = parseInt(chapter, 10);

    let nextVerseNum = direction === 'next' ? currentVerseNum + 1 : currentVerseNum - 1;
    
    const bible = bibles[translation];
    const book = bible.find(b => b.name.toLowerCase() === book_name.toLowerCase());

    if (!book) {
        setError("Book not found for navigation.");
        return;
    }

    let currentChapter = book.chapters.find(c => c.chapter === currentChapterNum);

    if (nextVerseNum < 1) {
        if (currentChapterNum > 1) {
            const prevChapter = book.chapters.find(c => c.chapter === currentChapterNum - 1);
            if (prevChapter) {
                currentChapterNum--;
                nextVerseNum = prevChapter.verses.length;
                currentChapter = prevChapter;
            } else {
                setError("Previous chapter not found.");
                return;
            }
        } else {
            setError("Already at the first verse of the first chapter.");
            return;
        }
    } else if (currentChapter && nextVerseNum > currentChapter.verses.length) {
        if (currentChapterNum < book.chapters.length) {
            const nextChapter = book.chapters.find(c => c.chapter === currentChapterNum + 1);
            if (nextChapter) {
                currentChapterNum++;
                nextVerseNum = 1;
            } else {
                setError("Next chapter not found.");
                return;
            }
        } else {
            setError("Already at the last verse of the last chapter.");
            return;
        }
    }

    const newChapter = book.chapters.find(c => c.chapter === currentChapterNum);
    const newVerse = newChapter ? newChapter.verses.find(v => v.verse === nextVerseNum) : undefined;

    if (newVerse) {
        const newVerseData = {
            reference: `${book.name} ${currentChapterNum}:${nextVerseNum}`,
            text: newVerse.text,
            book_name: book.name,
            chapter: currentChapterNum,
            verse: nextVerseNum,
        };
        setFocusedVerse(newVerseData);
        onVerseSelect({ id: newVerseData.reference, ref: newVerseData.reference, text: newVerseData.text, type: 'bible' });
    } else {
        setError("Could not navigate to the verse.");
    }
}, [focusedVerse, translation, onVerseSelect]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <BookOpen size={20} className={styles.icon} />
        <h3 className={styles.title}>Bible Search</h3>
      </div>
      <div className={styles.searchContainer}>
        <div className={styles.searchBar}>
          <input
            type="text"
            value={query}
            onChange={handleQueryChange}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="e.g., John 3:16-17"
            className={styles.searchInput}
            autoComplete="off"
          />
          <div className={styles.translationSelector}>
            <select
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              className={styles.select}
            >
              {Object.entries(BIBLE_TRANSLATIONS).map(([value, name]) => (
                <option key={value} value={value}>{name}</option>
              ))}
            </select>
          </div>
          <button onClick={handleSearch} className={styles.searchButton} disabled={isLoading}>
            <Search size={18} />
          </button>
        </div>
        {suggestions.length > 0 && (
          <div className={styles.suggestionsList}>
            {suggestions.map((book, index) => (
              <div 
                key={index} 
                className={styles.suggestionItem}
                onClick={() => handleSuggestionClick(book)}>
                {book}
              </div>
            ))}
          </div>
        )}
      </div>

      {focusedVerse && (
        <div className={styles.navigation}>
            <button onClick={() => handleNavigate('prev')} disabled={isLoading} className={styles.navButton}>
                <ArrowLeft size={16} />
            </button>
            <div className={styles.navReference}>{focusedVerse.reference}</div>
            <button onClick={() => handleNavigate('next')} disabled={isLoading} className={styles.navButton}>
                <ArrowRight size={16} />
            </button>
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
      {isLoading && <p className={styles.loading}>Searching...</p>}

      <div className={styles.results}>
        {results.map((result, index) => (
          <div key={index} className={`${styles.verse} ${focusedVerse && focusedVerse.reference === result.reference ? styles.verseActive : ''}`} onClick={() => handleVerseClick(result)}>
            <strong className={styles.verseReference}>{result.reference}</strong>
            <p className={styles.verseText}>{result.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
