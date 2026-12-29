import React from 'react';

interface VisualizerProps {
  shirt?: any;
  trouser?: any;
  language?: string;
}

/**
 * Returns the appropriate SVG path + label for the bottom garment based on trouser style.
 */
function getTrouserShape(style: string) {
  const s = (style || '').toLowerCase();

  if (s.includes('palazzo') || s.includes('bell bottom') || s.includes('bootcut')) {
    // Wide flared bottom
    return {
      label: s.includes('palazzo') ? 'Palazzo' : s.includes('bell') ? 'Bell Bottom' : 'Bootcut',
      path: `M 30 10 L 130 10 L 150 90 L 160 300 L 80 300 L 80 150 L 80 300 L 0 300 L 10 90 Z`,
      ankleWidth: 160, // wide ankles
    };
  }
  if (s.includes('shalwar') || s.includes('patiala') || s.includes('dhoti')) {
    // Puffy top, narrow bottom
    return {
      label: s.includes('patiala') ? 'Patiala Shalwar' : s.includes('dhoti') ? 'Dhoti' : 'Shalwar',
      path: `M 20 10 L 140 10 Q 160 100 140 150 L 110 300 L 80 300 L 80 150 L 80 300 L 50 300 L 20 150 Q 0 100 20 10 Z`,
      ankleWidth: 60, // narrow ankles for shalwar
    };
  }
  if (s.includes('churidar') || s.includes('cigarette') || s.includes('tapered')) {
    // Tight narrow bottom
    return {
      label: s.includes('churidar') ? 'Churidar' : s.includes('cigarette') ? 'Cigarette' : 'Tapered',
      path: `M 40 10 L 120 10 L 140 90 L 130 150 L 95 300 L 80 300 L 80 150 L 80 300 L 65 300 L 30 150 L 20 90 Z`,
      ankleWidth: 30, // very narrow
    };
  }
  if (s.includes('trouser') || s.includes('pant') || s.includes('straight')) {
    // Western straight cut trouser
    return {
      label: 'Straight Trouser',
      path: `M 35 10 L 125 10 L 145 90 L 130 300 L 80 300 L 80 150 L 80 300 L 30 300 L 15 90 Z`,
      ankleWidth: 90,
    };
  }
  // Default: Simple Pakistani shalwar/trouser
  return {
    label: 'Simple',
    path: `M 30 10 L 130 10 L 150 90 L 150 150 L 120 300 L 80 300 L 90 150 L 70 150 L 80 300 L 40 300 L 10 150 L 10 90 Z`,
    ankleWidth: 80,
  };
}

export const MeasurementVisualizer: React.FC<VisualizerProps> = ({ shirt, trouser }) => {
  const s = shirt || {};
  const t = trouser || {};

  const hasShirtData = s.lengthFront || s.chest || s.shoulder || s.waist || s.hip;
  const hasTrouserData = t.length || t.waist || t.hip || t.thigh || t.pauncha || t.ankleOpening;

  const trouserStyle = t.style || 'Simple';
  const trouserShape = getTrouserShape(trouserStyle);

  // Determine if palazzo/wide style to show additional options
  const isWide = ['palazzo', 'bell bottom', 'bootcut'].some(k => trouserStyle.toLowerCase().includes(k));
  const isShalwar = ['shalwar', 'patiala', 'dhoti'].some(k => trouserStyle.toLowerCase().includes(k));

  const Badge = ({ x, y, value, label, color = "#ca8a04" }: any) => {
    if (!value || value === '') return null;
    return (
      <g transform={`translate(${x}, ${y})`}>
        <rect x="-18" y="-9" width="36" height="18" rx="4" fill="#1e293b" />
        <text x="0" y="1" fill="white" fontSize="9" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">
          {value}
        </text>
        {label && (
          <text x="-22" y="1" fill="#94a3b8" fontSize="7" textAnchor="end" dominantBaseline="middle">
            {label}
          </text>
        )}
      </g>
    );
  };

  const DashedLine = ({ x1, y1, x2, y2, color = "#fbbf24" }: any) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="1.5" strokeDasharray="4 4" />
  );

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="flex-1 relative p-4 flex items-center justify-center min-h-[300px]">
        <svg viewBox="0 0 500 420" className="w-full h-full max-h-[420px]">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#fbbf24" />
            </marker>
          </defs>

          {/* ================= SHIRT SKETCH ================= */}
          <g transform="translate(30, 30)">
            {/* Base Body - modified by daman style */}
            <path
              d={`M 80 10 Q 100 22 120 10 L 155 22 L 155 75 L 132 92 L 142 165 L 152 225 L ${s.damanStyle === 'Round' ? '162 310 Q 100 340 38 310' : '162 330 L 38 330'} L 48 225 L 58 165 L 68 92 L 45 75 L 45 22 Z`}
              fill="none" stroke="#334155" strokeWidth="1.5"
            />
            
            {/* Dynamic Neck */}
            {s.neckStyle === 'V-Neck' && (
              <path d="M 85 15 L 100 45 L 115 15" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
            )}
            {s.neckStyle === 'Ban/Collar' && (
              <path d="M 80 10 L 80 5 L 120 5 L 120 10 Z M 95 10 L 95 35 M 105 10 L 105 35" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
            )}
            {s.neckStyle === 'Boat' && (
              <path d="M 70 18 Q 100 35 130 18" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
            )}
            {s.neckStyle === 'Square' && (
              <path d="M 85 15 L 85 35 L 115 35 L 115 15" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
            )}
            {s.neckStyle === 'Sweetheart' && (
              <path d="M 85 15 Q 92 20 100 35 Q 108 20 115 15" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
            )}
            {(!s.neckStyle || s.neckStyle === 'Round') && (
              <path d="M 85 15 Q 100 40 115 15" fill="none" stroke="#3b82f6" strokeWidth="1.5" />
            )}
            
            {s.neckStyle && (
              <text x="100" y="55" fill="#3b82f6" fontSize="7" fontWeight="bold" textAnchor="middle">{s.neckStyle}</text>
            )}

            {/* Dynamic Sleeve (Right Side) */}
            {s.sleeveStyle === 'Half' ? (
                <path d="M 155 22 L 190 50 L 165 75 L 132 92" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
            ) : s.sleeveStyle === 'Bell' ? (
                <path d="M 155 22 L 235 75 L 205 155 L 132 92" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
            ) : (
                <path d="M 155 22 L 230 85 L 195 148 L 132 92" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
            )}

            {/* Measurement lines */}
            <DashedLine x1="45" y1="22" x2="155" y2="22" />
            <Badge x="100" y="22" value={s.shoulder} label="SHOULDER" />

            <DashedLine x1="68" y1="92" x2="132" y2="92" />
            <Badge x="100" y="92" value={s.chest} label="CHEST" />

            <DashedLine x1="58" y1="165" x2="142" y2="165" />
            <Badge x="100" y="165" value={s.waist} label="WAIST" />

            <DashedLine x1="48" y1="225" x2="152" y2="225" />
            <Badge x="100" y="225" value={s.hip} label="HIP" />

            <DashedLine x1="38" y1="330" x2="162" y2="330" color="#3b82f6" />
            <Badge x="100" y="330" value={s.lengthFront} label="LENGTH" color="#3b82f6" />

            {/* Chak */}
            <DashedLine x1="162" y1="225" x2="162" y2="330" color="#ef4444" />
            <Badge x="175" y="278" value={s.slitLength} label="CHAK" color="#ef4444" />

            {/* Sleeve measurements */}
            {s.sleeveStyle === 'Half' ? (
                <>
                  <Badge x="175" y="60" value={s.sleeveLength} />
                  <Badge x="170" y="80" value={s.cuffWidth} />
                </>
            ) : s.sleeveStyle === 'Bell' ? (
                <>
                  <Badge x="200" y="80" value={s.sleeveLength} />
                  <Badge x="210" y="145" value={s.cuffWidth} />
                </>
            ) : (
                <>
                  <Badge x="195" y="85" value={s.sleeveLength} />
                  <Badge x="195" y="148" value={s.cuffWidth} />
                </>
            )}

            {/* Daman/Style note */}
            {(s.damanStyle && s.damanStyle !== 'Straight') && (
              <text x="100" y="348" fill="#6366f1" fontSize="7" fontWeight="bold" textAnchor="middle">
                Daman: {s.damanStyle}
              </text>
            )}
            {s.laceNote && (
              <text x="100" y="360" fill="#f97316" fontSize="7" fontWeight="bold" textAnchor="middle">
                Lace: {s.laceNote}
              </text>

            )}
          </g>

          {/* ================= TROUSER / BOTTOM SKETCH ================= */}
          <g transform="translate(300, 30)">
            {/* Style label at top */}
            <text x="80" y="-5" fill="#64748b" fontSize="8" fontWeight="bold" textAnchor="middle" className="uppercase">
              {trouserShape.label}
            </text>

            <path
              d={trouserShape.path}
              fill="none" stroke="#334155" strokeWidth="1.5"
            />
            {/* Crotch separator */}
            <line x1="80" y1="145" x2="80" y2="160" stroke="#334155" strokeWidth="1.5" />

            {/* Waist */}
            <DashedLine x1="30" y1="10" x2="130" y2="10" />
            <Badge x="80" y="10" value={t.waist} label="WAIST" />

            {/* Hip */}
            <DashedLine x1="10" y1="90" x2="150" y2="90" />
            <Badge x="80" y="90" value={t.hip} label="HIP" />

            {/* Thigh */}
            <DashedLine x1="70" y1="150" x2="145" y2="150" />
            <Badge x="110" y="150" value={t.thigh} label="THIGH" />

            {/* Length */}
            <DashedLine x1="155" y1="90" x2="155" y2="300" color="#3b82f6" />
            <Badge x="168" y="200" value={t.length} color="#3b82f6" />

            {/* Pauncha */}
            <DashedLine x1="40" y1="300" x2="120" y2="300" />
            <Badge x="80" y="300" value={t.pauncha || t.ankleOpening} label="PONCHA" />

            {/* Ghera (for wide styles) */}
            {isWide && t.ghera && (
              <>
                <DashedLine x1="0" y1="300" x2="160" y2="300" color="#8b5cf6" />
                <Badge x="80" y="320" value={t.ghera} label="GHERA" color="#8b5cf6" />
              </>
            )}

            {/* Shalwar-specific: puffy indication */}
            {isShalwar && (
              <text x="80" y="340" fill="#8b5cf6" fontSize="7" fontWeight="bold" textAnchor="middle">
                {t.paunchaLace ? '✓ Pauncha Lace' : ''}
                {t.trouserPlates ? ' ✓ Plates' : ''}
              </text>
            )}

            {/* Lace note on trouser */}
            {t.paunchaLace && !isShalwar && (
              <text x="80" y="318" fill="#f97316" fontSize="7" fontWeight="bold" textAnchor="middle">
                Pauncha Lace
              </text>
            )}
          </g>

          {(!hasShirtData && !hasTrouserData) && (
            <text x="250" y="210" fill="#cbd5e1" fontSize="16" fontWeight="bold" textAnchor="middle">
              Enter measurements to visualize
            </text>
          )}
        </svg>
      </div>

      {/* ================= DESIGN SUMMARY FOOTER ================= */}
      <div className="bg-slate-50 p-4 border-t border-slate-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-bold text-slate-700">
          <div>
            <span className="text-slate-400 font-medium block mb-1 uppercase text-[10px]">Neck</span>
            <span className={s.neckStyle && s.neckStyle !== 'Round' ? 'text-blue-600' : ''}>{s.neckStyle || 'Round'}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block mb-1 uppercase text-[10px]">Daman</span>
            <span className={s.damanStyle && s.damanStyle !== 'Straight' ? 'text-green-600' : ''}>{s.damanStyle || 'Straight'}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block mb-1 uppercase text-[10px]">Chak</span>
            <span className={s.chakDesign && s.chakDesign !== 'Simple' ? 'text-purple-600' : ''}>{s.chakDesign || 'Simple'}</span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block mb-1 uppercase text-[10px]">Bottom Style</span>
            <span className={t.style && t.style !== 'Simple' ? 'text-orange-600 font-black' : ''}>{trouserShape.label}</span>
          </div>
        </div>

        {/* Lace / Piping / Pintex Summary */}
        <div className="flex gap-4 mt-3 pt-3 border-t border-slate-200/50 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <span className="w-6 h-1 border-b-2 border-dashed border-orange-500 inline-block"></span>
            Lace: <span className="text-slate-900">{s.laceNote || 'None'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <span className="w-4 h-4 bg-blue-500 rounded-sm inline-block"></span>
            Piping: <span className="text-slate-900">{s.pipingNote || 'None'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <span className="w-4 h-4 bg-purple-500 rounded-sm inline-block"></span>
            Pintex: <span className="text-slate-900">{s.pintexNote || 'None'}</span>
          </div>
          {t.paunchaLace && (
            <div className="flex items-center gap-2 text-xs font-bold text-orange-600">
              ✓ Pauncha Lace
            </div>
          )}
          {t.trouserPlates && (
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600">
              ✓ Trouser Plates
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
