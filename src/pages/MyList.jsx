import { useNavigate } from 'react-router-dom';
import { useMyListContext } from '../context/useMyListContext';
import MediaCard from '../components/MediaCard';
import './MyList.css';

function MyList() {
  const { myList } = useMyListContext();
  const navigate = useNavigate();

  return (
    <div className="my-list">
      <header className="my-list__header">
        <p className="my-list__eyebrow">Saved · {myList.length} title{myList.length === 1 ? '' : 's'}</p>
        <h1 className="my-list__title">My List</h1>
        <p className="my-list__lede">
          Titles you save live in this browser only and are not synced across devices.
        </p>
      </header>

      {myList.length === 0 ? (
        <div className="my-list__empty">
          <span className="my-list__empty-glyph" aria-hidden="true">＋</span>
          <p>Your list is empty. Start adding films or series from any row.</p>
        </div>
      ) : (
        <div className="my-list__grid">
          {myList.map((item) => (
            <MediaCard
              key={`${item.media_type}-${item.id}`}
              item={item}
              variant="poster"
              onClick={(m) => navigate(`/title/${m.media_type}/${m.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyList;
