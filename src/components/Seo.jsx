
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { generateBreadcrumbs } from '../lib/breadcrumbGenerator';

const Seo = ({
  title,
  description,
  keywords,
  type = 'website',
  imageData,
  author,
  datePublished,
  dateModified,
  location,
  startDate,
  endDate,
}) => {
  const { pathname } = useLocation();
  // Aligned with your production domain
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.pefak56church.top';

  const fullUrl = `${origin}${pathname}`;
  const breadcrumbs = generateBreadcrumbs(pathname);

  const basePublisher = {
    "@type": "Organization",
    "name": "PEFA Kawangware 56 Church",
    "url": origin,
    "logo": {
      "@type": "ImageObject",
      "url": "https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png"
    }
  };

  let primarySchema;

  switch (type) {
    case 'blogpost':
      primarySchema = {
        "@type": "BlogPosting",
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": fullUrl
        },
        "headline": title ? title.toUpperCase() : 'PEFA Kawangware 56 Church',
        "description": description,
        "image": imageData || "https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png",
        "author": {
          "@type": "Person",
          "name": author || "PEFA Kawangware 56"
        },
        "publisher": basePublisher,
        "datePublished": datePublished,
        "dateModified": dateModified || datePublished
      };
      break;

    case 'sermon':
      primarySchema = {
        "@type": "PodcastEpisode",
        "partOfSeries": {
          "@type": "PodcastSeries",
          "name": "PEFA 56 Sermons"
        },
        "name": title ? title.toUpperCase() : 'PEFA 56 Sermon',
        "description": description,
        "url": fullUrl,
        "datePublished": datePublished,
        "publisher": basePublisher
      };
      break;

    case 'event':
      primarySchema = {
        "@type": "Event",
        "name": title ? title.toUpperCase() : 'PEFA 56 Event',
        "description": description,
        "startDate": startDate,
        "endDate": endDate || startDate,
        "location": {
          "@type": "Place",
          "name": location || "PEFA Kawangware 56 Church, Nairobi",
          "address": location || "Kawangware, Nairobi, Kenya"
        },
        "image": imageData || "https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png",
        "organizer": basePublisher
      };
      break;

    default:
      primarySchema = {
        "@type": "WebSite",
        "url": `${origin}/`,
        "name": "PEFA Kawangware 56 Church",
        "publisher": basePublisher,
        "potentialAction": {
          "@type": "SearchAction",
          "target": `${origin}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string"
        }
      };
  }

  // Construct Graph to securely include Breadcrumbs without breaking primary schema type
  const jsonLdGraph = {
    "@context": "https://schema.org",
    "@graph": [
      primarySchema,
      ...(breadcrumbs && breadcrumbs.length > 1 ? [{
        "@type": "BreadcrumbList",
        "itemListElement": breadcrumbs.map((breadcrumb, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": breadcrumb.name,
          "item": `${origin}${breadcrumb.href}`
        }))
      }] : [])
    ]
  };

  const seoTitle = title ? `${title.toUpperCase()} | PEFA Kawangware 56` : 'PEFA Kawangware 56 Church | Nairobi, Kenya';
  const seoDescription = description || 'Welcome to PEFA Kawangware 56 Church. Join our community in Nairobi for transformative sermons, worship, and fellowship. A place to belong, a place to grow.';
  const seoImage = imageData || "https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png";

  return (
    <Helmet>
      <title>{seoTitle}</title>
      <meta name="description" content={seoDescription} />
      <meta name="keywords" content={keywords || 'PEFA Church, Kawangware 56, Church in Nairobi, PEFA Kenya, Christian Community, Sermons, Prayer Requests'} />
      <link rel="canonical" href={fullUrl} />

      {/* Open Graph / Social Sharing */}
      <meta property="og:title" content={seoTitle} />
      <meta property="og:description" content={seoDescription} />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:type" content={type === 'event' ? 'event' : 'website'} />
      <meta property="og:image" content={seoImage} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seoTitle} />
      <meta name="twitter:description" content={seoDescription} />
      <meta name="twitter:image" content={seoImage} />

      {/* Event specific meta tags */}
      {type === 'event' && startDate && (
        <>
          <meta property="event:start_time" content={startDate} />
          {endDate && <meta property="event:end_time" content={endDate} />}
        </>
      )}

      {/* Structured JSON-LD Data Graph */}
      <script type="application/ld+json">
        {JSON.stringify(jsonLdGraph)}
      </script>
    </Helmet>
  );
};

export default Seo;