import { ImageResponse } from 'next/og'

export const alt =
  "House Rentals | Find a place you'll love to call home in Pakistan"
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          background: '#FAF5EF',
          color: '#30252A',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
            width: 370,
            padding: 42,
            background: 'linear-gradient(145deg, #632D3D 0%, #45202C 100%)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: -85,
              top: 155,
              width: 240,
              height: 240,
              border: '1px solid rgba(213, 185, 155, 0.22)',
              borderRadius: 120,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -45,
              top: 195,
              width: 160,
              height: 160,
              border: '1px solid rgba(213, 185, 155, 0.22)',
              borderRadius: 80,
            }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 48,
                height: 48,
                borderRadius: 14,
                background: '#D5B99B',
                color: '#45202C',
                fontSize: 26,
                fontWeight: 700,
              }}
            >
              H
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                color: '#FFFFFF',
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: 1,
                lineHeight: 1.15,
              }}
            >
              <span>HOUSE</span>
              <span>RENTALS</span>
            </div>
          </div>

          <svg
            width="230"
            height="220"
            viewBox="0 0 240 220"
            style={{ alignSelf: 'center' }}
          >
            <path
              d="M25 105 120 28l95 77"
              fill="none"
              stroke="#D5B99B"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M50 96v103h140V96l-70-57z" fill="#FAF5EF" />
            <rect x="69" y="119" width="31" height="31" rx="3" fill="#B97883" />
            <rect x="140" y="119" width="31" height="31" rx="3" fill="#B97883" />
            <rect x="101" y="151" width="38" height="48" rx="3" fill="#632D3D" />
            <circle cx="130" cy="176" r="2" fill="#D5B99B" />
          </svg>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span style={{ color: '#F3EAE0', fontSize: 20 }}>
              A home that fits
            </span>
            <span style={{ color: '#D5B99B', fontSize: 20, fontWeight: 700 }}>
              the way you live.
            </span>
          </div>

        </div>

        <div
          style={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '56px 62px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              color: '#914B5B',
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: 3,
            }}
          >
            <div
              style={{
                width: 34,
                height: 3,
                borderRadius: 2,
                background: '#D5B99B',
              }}
            />
            PREMIUM RENTAL HOMES
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              marginTop: 26,
              color: '#45202C',
              fontSize: 62,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: -1.5,
            }}
          >
            <span>Find a place</span>
            <span>you&apos;ll love to</span>
            <span>call home.</span>
          </div>

          <div
            style={{
              display: 'flex',
              maxWidth: 660,
              marginTop: 22,
              color: '#776B6E',
              fontSize: 22,
              lineHeight: 1.4,
            }}
          >
            Explore verified homes, compare rent, and find your next place
            across Pakistan.
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '11px 16px',
                border: '1px solid #E9DED8',
                borderRadius: 24,
                background: '#FFFFFF',
                color: '#632D3D',
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Verified listings
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '11px 16px',
                border: '1px solid #E9DED8',
                borderRadius: 24,
                background: '#FFFFFF',
                color: '#632D3D',
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Clear rental costs
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
