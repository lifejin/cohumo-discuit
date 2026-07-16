/* eslint-disable no-unused-vars */
import PropTypes from 'prop-types';
import { memo, useCallback, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Link from './Link';
import { YoutubeEmbed } from './PostCard/embed';

const isInternalLink = (link) => {
  try {
    const url = new URL(link, `${window.location.protocol}//${window.location.host}`);
    if (
      url.hostname === window.location.hostname &&
      url.protocol === window.location.protocol &&
      url.port === window.location.port
    ) {
      return true;
    }
  } catch (_) {
    return false;
  }
  return false;
};

const parseUrl = (url) => {
  try {
    return new URL(url, `${window.location.protocol}//${window.location.host}`);
  } catch (_) {
    return null;
  }
};

const isYoutubeUrl = (href) => {
  const url = parseUrl(href);
  if (!url) return false;
  return ['youtube.com', 'www.youtube.com', 'youtu.be', 'm.youtube.com'].includes(url.hostname);
};

const isVideoUrl = (href) => {
  const url = parseUrl(href);
  if (!url) return false;
  return /\.(mp4|webm|ogg)$/i.test(url.pathname);
};

const imagePosterUrl = (value) => {
  const url = parseUrl(value);
  if (!url || !/^https?:$/.test(url.protocol)) return undefined;
  return /\.(avif|gif|jpe?g|png|webp)$/i.test(url.pathname) ? url.toString() : undefined;
};

const markdownVideoPosters = (body) => {
  const posters = new Map();
  const pattern = /!\[[^\]]*\]\(<?([^\s)>]+)>?\)\s*\[video\]\(<?(https?:\/\/[^\s)>]+)>?(?:\s+"[^"]*")?\)/gi;
  let match;
  while ((match = pattern.exec(body || '')) !== null) {
    const poster = imagePosterUrl(match[1]);
    const video = parseUrl(match[2]);
    if (poster && video && isVideoUrl(video.toString())) posters.set(video.toString(), poster);
  }
  return posters;
};

const MarkdownBody = ({ children, noLinks = false, renderImages = false, veryBasic = false }) => {
  const videoPosters = useMemo(() => markdownVideoPosters(children), [children]);
  const renderNoLink = useCallback(({ node, ...props }) => {
    if (isVideoUrl(props.href)) {
      // eslint-disable-next-line react/prop-types
      const poster = imagePosterUrl(props.title) || videoPosters.get(parseUrl(props.href)?.toString());
      return (
        <video className="markdown-video" controls muted preload="metadata" playsInline poster={poster}>
          <source src={props.href} />
        </video>
      );
    }
    return <span className="anchor" {...props} />;
  }, [videoPosters]);

  const renderLink = useCallback(({ node, ...props }) => {
    if (isYoutubeUrl(props.href)) {
      return <YoutubeEmbed url={props.href} />;
    }
    if (isVideoUrl(props.href)) {
      // eslint-disable-next-line react/prop-types
      const poster = imagePosterUrl(props.title) || videoPosters.get(parseUrl(props.href)?.toString());
      return (
        <video className="markdown-video" controls muted preload="metadata" playsInline poster={poster}>
          <source src={props.href} />
        </video>
      );
    }
    // eslint-disable-next-line react/prop-types
    if (isInternalLink(props.href)) {
      // eslint-disable-next-line react/prop-types
      const url = new URL(props.href, `${window.location.protocol}//${window.location.host}`);
      const to = `${url.pathname}${url.search}${url.hash}`;
      if (to.startsWith('/images/')) {
        return <a href={to} rel="noreferrer noopener nofollow" target="_blank" {...props} />;
      }
      return <Link to={to} {...props} />;
    }
    return <a target="_blank" rel="noreferrer noopener nofollow" {...props} />;
  }, [videoPosters]);

  const renderImage = useCallback(({ node, src }) => {
    if (noLinks && !renderImages) return <span className="anchor">{src}</span>;
    if (noLinks) return <img src={src} alt="" loading="lazy" />;
    return (
        <a
          className="markdown-image-link"
          target="_blank"
          rel="noreferrer noopener nofollow"
          href={src}
        >
          <img src={src} alt="" loading="lazy" />
        </a>
    );
  }, [noLinks, renderImages]);

  const renderAnchor = noLinks ? renderNoLink : renderLink;
  const config = useMemo(() => ({
    h1: ({ node, ...props }) => <div className="h1" {...props} />,
    h2: ({ node, ...props }) => <div className="h2" {...props} />,
    h3: ({ node, ...props }) => <div className="h3" {...props} />,
    h4: ({ node, ...props }) => <div className="h4" {...props} />,
    h5: ({ node, ...props }) => <div className="h5" {...props} />,
    h6: ({ node, ...props }) => <div className="h6" {...props} />,
    a: renderAnchor,
    img: renderImage,
    pre: ({ node, children }) => (
      <div className="markdown-body-pre-box">
        <pre>{children}</pre>
      </div>
    ),
  }), [renderAnchor, renderImage]);

  const veryBasicConfig = useMemo(() => ({
    h1: ({ node, ...props }) => <div className="" {...props} />,
    h2: ({ node, ...props }) => <div className="" {...props} />,
    h3: ({ node, ...props }) => <div className="" {...props} />,
    h4: ({ node, ...props }) => <div className="" {...props} />,
    h5: ({ node, ...props }) => <div className="" {...props} />,
    h6: ({ node, ...props }) => <div className="" {...props} />,
    a: renderAnchor,
    img: renderImage,
    pre: ({ node, children }) => (
      <div className="markdown-body-pre-box">
        <pre>{children}</pre>
      </div>
    ),
    hr: () => null,
  }), [renderAnchor, renderImage]);

  return (
    <div className="markdown-body">
      {children && (
        <ReactMarkdown
          components={veryBasic ? veryBasicConfig : config}
          remarkPlugins={[remarkGfm]}
          skipHtml
        >
          {children}
        </ReactMarkdown>
      )}
    </div>
  );
};

MarkdownBody.propTypes = {
  children: PropTypes.string,
  noLinks: PropTypes.bool,
  renderImages: PropTypes.bool,
  veryBasic: PropTypes.bool,
};

export default memo(MarkdownBody);
