import { useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router';
import { onKeyEnter } from '../../helper';
import { ButtonSearch } from '../Button';

const Search = ({ autoFocus = false, onSearch }: { autoFocus?: boolean; onSearch?: () => void }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && inputRef.current && active.nodeName === 'BODY' && event.key === '/') {
        inputRef.current.focus();
        event.preventDefault();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const history = useHistory();
  const handleSearch = () => {
    const query = searchQuery.trim();
    if (!query) return;
    history.push(`/search?q=${encodeURIComponent(query)}`);
    onSearch?.();
  };

  return (
    <div className="input-search">
      <input
        autoFocus={autoFocus}
        ref={inputRef}
        type="text"
        placeholder="Search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onKeyDown={(e) => onKeyEnter(e, handleSearch)}
        onSubmit={handleSearch}
      />
      <ButtonSearch onClick={handleSearch} />
    </div>
  );
};

export default Search;
