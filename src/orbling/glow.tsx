export function Glow() {
  return (
    <>
      <svg className="orbling-dots" viewBox="-0.75 -0.75 1.5 1.5">
        <path />
      </svg>
      <span className="orbling-body">
        <span className="orbling-aura" />
        <span className="orbling-mask">
          <span className="orbling-ball">
            <canvas className="orbling-heat" />
            <span className="orbling-spots">
              <i />
              <i />
              <i />
            </span>
            <span className="orbling-tone" />
            <span className="orbling-gloss" />
            <span className="orbling-eyes">
              <i />
              <i />
            </span>
          </span>
        </span>
      </span>
    </>
  );
}
