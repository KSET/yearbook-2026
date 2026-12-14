import React, { useState, useEffect, useRef } from 'react';

interface Member {
  firstName?: string;
  lastName?: string;
  quote?: string;
  mostLikely?: string;
  photo?: string;   // carousel item (single photo per member)
  photo1?: string;  // flip-enabled carousel item - front
  photo2?: string;  // flip-enabled carousel item - back
  displayName?: string; // name shown under the front photo (2025: as people wrote it themselves)
}

// Same look as older years ("quote"), but don't double up if people already quoted themselves.
const withQuotes = (quote: string) => (/^["“„]/.test(quote) ? quote : `"${quote}"`);

interface GalleryProps {
  members: Member[];
  year: string;
}

const Gallery: React.FC<GalleryProps> = ({ members, year }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
  // Cards with a back side (photo2) flip on click; anything else (e.g. group photos) is a plain slide.
  const hasBack = (member: Member) => Boolean(member.photo1 && member.photo2);
  // 2025 photos already carry everything, so no name/quote caption over them.
  const showCaption = year !== "2025";

  // Swipe on phones: remember where the finger went down, decide on lift.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const justSwiped = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // Mostly sideways and far enough: change photo (left = next, right = previous)
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      justSwiped.current = true; // so the swipe does not also flip the card
      setTimeout(() => { justSwiped.current = false; }, 400);
      if (dx < 0) handleNext(); else handlePrevious();
    }
  };

  const toggleFlip = (index: number) => {
    if (justSwiped.current) return;
    setFlippedCards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const handlePrevious = () => {
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? members.length - 1 : prevIndex - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prevIndex) => (prevIndex === members.length - 1 ? 0 : prevIndex + 1));
  };

  const handleIndicatorClick = (index: number) => {
    setCurrentIndex(index);
  };

  // TIPKOVNICA LOOP CAROUSEL WOOO
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        setCurrentIndex(prev => (prev === 0 ? members.length - 1 : prev - 1));
      } else if (event.key === "ArrowRight") {
        setCurrentIndex(prev => (prev === members.length - 1 ? 0 : prev + 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [members.length]);

  return (
    <div
      className="carousel-slide bg-dark"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Indicators */}
      <ol className="carousel-indicators">
        {members.map((_, index) => (
          <li
            key={index}
            onClick={() => handleIndicatorClick(index)}
            className={index === currentIndex ? 'active' : ''}
          />
        ))}
      </ol>

      {/* Carousel items */}
      <div className="carousel-inner">
        {members.map((member, index) => (
          <div
            key={index}
            className={`carousel-item ${index === currentIndex ? 'active' : ''}`}
          >
            {hasBack(member) ? (
              <div
                className="flip-carousel-item"
                onClick={() => toggleFlip(index)}
              >
                <div className={`flip-card-inner ${flippedCards.has(index) ? 'flipped' : ''}`}>
                  <div className="flip-front">
                    <img
                      src={member.photo1}
                      alt={member.displayName ?? `${member.firstName} ${member.lastName}`}
                    />
                    {(member.displayName || member.quote) && (
                      <div className="carousel-caption member-caption flip-caption">
                        {member.displayName && <h2>{member.displayName}</h2>}
                        {member.quote && <h4>{withQuotes(member.quote)}</h4>}
                      </div>
                    )}
                  </div>
                  <div className="flip-back">
                    <img
                      src={member.photo2}
                      alt={member.firstName ? `${member.firstName} ${member.lastName}` : 'Flip photo back'}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <img
                  className="member"
                  src={member.photo}
                  alt={`${member.firstName} ${member.lastName}`}
                />
                {showCaption && <div className="carousel-caption d-none d-md-block member-caption">
                  <h2>{member.firstName} {member.lastName}</h2>
                  {member.quote && <h4>"{member.quote}"</h4>}
                  {member.mostLikely && <h5>{member.mostLikely}</h5>}
                </div>}
              </>
            )}
          </div>
        ))}
      </div>

      {/* Controls */}
      <button
        className="carousel-control-prev"
        onClick={handlePrevious}
        aria-label="Previous"
      >
        ❮
      </button>
      <button
        className="carousel-control-next"
        onClick={handleNext}
        aria-label="Next"
      >
        ❯
      </button>
    </div>
  );
};

export default Gallery;
