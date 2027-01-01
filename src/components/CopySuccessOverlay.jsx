import React from 'react';

/** Says the prompt was copied, for anyone who used the keyboard or can't see the button change. */
const CopySuccessOverlay = ({ show, progressMessage, streak = 0 }) => (
  <div className="pp-toast" role="status" data-show={show || undefined}>
    {show && <><b>Prompt copied</b>{progressMessage?.message && <span>{progressMessage.message}</span>}{streak >= 3 && <span>{streak} days in a row</span>}</>}
  </div>
);

export default CopySuccessOverlay;
