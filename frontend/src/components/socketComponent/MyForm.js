import React, { useState } from 'react';
import { socket } from '../../socket.js';

export function MyForm() {
  const [value, setValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function onSubmit(event) {
    event.preventDefault();
    setIsLoading(true);

    socket.timeout(5000).emit('send_message', value, (err) => {
      if (err) {
        // the server did not acknowledge the event in the given delay
      }
      setIsLoading(false);
    });
  }

  return (
    <form onSubmit={ onSubmit }>
      <input value={ value } onChange={ e => setValue(e.target.value) } />

      <button type="submit" disabled={ isLoading }>Submit</button>
    </form>
  );
}