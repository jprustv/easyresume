import React from 'react';
import type { CoverLetterContent } from '../../types';

const MidnightCoverLetter: React.FC<{ content: CoverLetterContent }> = ({ content }) => {
  const { greeting, opening, bodyParagraphs, closing, signOff, fullName, email, phone } = content;
  return (
    <div className="bg-gray-900 text-gray-100 px-12 py-10 font-sans leading-relaxed">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{fullName}</h1>
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-gray-400">
          {email && <span><i className="fa-solid fa-envelope mr-1 text-gray-400" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1 text-gray-400" />{phone}</span>}
        </div>
        <hr className="mt-4 border-blue-500" />
      </header>
      <section className="space-y-4 text-base">
        <p className="font-medium">{greeting}</p>
        <p>{opening}</p>
        {bodyParagraphs.map((p, i) => <p key={i}>{p}</p>)}
        <p>{closing}</p>
      </section>
      <footer className="mt-8">
        <p>{signOff}</p>
        <p className="mt-2 font-semibold">{fullName}</p>
      </footer>
    </div>
  );
};

export default MidnightCoverLetter;
