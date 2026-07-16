import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { mfetchjson } from '../helper';
import { snackAlert, snackAlertError } from '../slices/mainSlice';

export function useImageEdit<T = unknown>(apiEndpoint: string, onComplete?: (data: T) => void) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const dispatch = useDispatch();

  const handleUpload = async (file: File) => {
    if (isUploading) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('image', file);
      const res = await mfetchjson(apiEndpoint, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      if (onComplete) onComplete(res as T);
      return res;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        dispatch(snackAlert('업로드 응답이 너무 오래 걸려 중단했습니다. 이미지 용량을 줄여 다시 시도해 주세요.', null));
      } else {
        dispatch(snackAlertError(error));
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting) return;
    try {
      setIsDeleting(true);
      const res = await mfetchjson(apiEndpoint, {
        method: 'DELETE',
      });
      if (onComplete) onComplete(res);
      return res;
    } catch (error) {
      dispatch(snackAlertError(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveAltText = async (altText: string, imageId: string) => {
    try {
      await mfetchjson(`/api/images/${imageId}`, {
        method: 'PUT',
        body: JSON.stringify({ altText }),
      });
      dispatch(snackAlert('Alt text saved.', null));
      return true;
    } catch (error) {
      dispatch(snackAlertError(error));
      return false;
    }
  };

  return {
    isUploading,
    isDeleting,
    handleUpload,
    handleDelete,
    handleSaveAltText,
  };
}
