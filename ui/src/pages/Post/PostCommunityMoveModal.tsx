import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { ButtonClose } from '../../components/Button';
import Modal from '../../components/Modal';
import { mfetchjson } from '../../helper';
import { Community } from '../../serverTypes';
import { snackAlertError } from '../../slices/mainSlice';

export interface PostCommunityMoveModalProps {
  open: boolean;
  currentCommunityId: string;
  moving: boolean;
  onClose: () => void;
  onMove: (community: Community) => void;
}

const PostCommunityMoveModal = ({
  open,
  currentCommunityId,
  moving,
  onClose,
  onMove,
}: PostCommunityMoveModalProps) => {
  const dispatch = useDispatch();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedId, setSelectedId] = useState(currentCommunityId);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    setSelectedId(currentCommunityId);
    setLoading(true);
    mfetchjson('/api/communities?sort=name_asc')
      .then((items: Community[]) => setCommunities(items))
      .catch((error) => dispatch(snackAlertError(error)))
      .finally(() => setLoading(false));
  }, [dispatch, open, currentCommunityId]);

  const selectedCommunity = communities.find((community) => community.id === selectedId);

  return (
    <Modal open={open} onClose={() => !moving && onClose()}>
      <div className="modal-card is-compact-mobile">
        <div className="modal-card-head">
          <div className="modal-card-title">커뮤니티 변경</div>
          <ButtonClose onClick={() => !moving && onClose()} />
        </div>
        <div className="modal-card-content">
          <label className="form-field">
            <span className="form-label">이동할 커뮤니티</span>
            <select
              className="form-control"
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              disabled={loading || moving}
            >
              {communities.map((community) => (
                <option key={community.id} value={community.id}>
                  {community.displayName || community.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="modal-card-actions">
          <button
            className="button-main"
            onClick={() => selectedCommunity && onMove(selectedCommunity)}
            disabled={!selectedCommunity || selectedId === currentCommunityId || loading || moving}
          >
            {moving ? '변경 중' : '변경'}
          </button>
          <button onClick={onClose} disabled={moving}>취소</button>
        </div>
      </div>
    </Modal>
  );
};

export default PostCommunityMoveModal;
