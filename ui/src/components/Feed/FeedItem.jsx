/* eslint-disable react-hooks/exhaustive-deps */
import PropTypes from 'prop-types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';

const FeedItem = ({
  itemKey,
  index,
  children,
  height,
  onHeightChange,
  keepRenderedHtml = false,
  initiallyInView,
  onViewChange,
}) => {
  const [ref, inView] = useInView({
    rootMargin: '200px 0px',
    threshold: 0,
    initialInView: initiallyInView || index < 6,
  });

  const [renderedOnce, setRenderedOnce] = useState(inView);
  useEffect(() => {
    if (inView) setRenderedOnce(true);
    onViewChange(itemKey, inView);
  }, [inView]);

  const [innerNode, setInnerNode] = useState(null);
  const heightRef = useRef(height);
  useEffect(() => {
    heightRef.current = height;
  }, [height]);

  const measureHeight = useCallback(
    (node) => {
      const { height: h } = node.getBoundingClientRect();
      if (heightRef.current !== h) onHeightChange(h);
    },
    [onHeightChange]
  );

  const innerRef = useCallback(
    (node) => {
      setInnerNode(node);
      if (node !== null && inView) {
        measureHeight(node);
      }
    },
    [inView, measureHeight]
  );

  useEffect(() => {
    if (!innerNode || !inView) {
      return;
    }
    measureHeight(innerNode);
    if (!window.ResizeObserver) {
      return;
    }
    const observer = new ResizeObserver(() => measureHeight(innerNode));
    observer.observe(innerNode);
    return () => observer.disconnect();
  }, [innerNode, inView, measureHeight]);

  return (
    <div className="feed-item" ref={ref} style={{ minHeight: height ?? '0px' }}>
      {(inView || (keepRenderedHtml && renderedOnce)) && (
        <div className="feed-item-item" ref={innerRef}>
          {children}
        </div>
      )}
    </div>
  );
};

FeedItem.propTypes = {
  itemKey: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  children: PropTypes.node,
  height: PropTypes.number,
  onHeightChange: PropTypes.func.isRequired,
  keepRenderedHtml: PropTypes.bool,
  initiallyInView: PropTypes.bool.isRequired,
  onViewChange: PropTypes.func.isRequired,
};

export default FeedItem;
