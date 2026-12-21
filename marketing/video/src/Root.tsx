import React from 'react';
import { Composition } from 'remotion';
import { VideoA, VideoB, VideoC } from './videos';

export const Root = () => (
  <>
    <Composition id="A" component={VideoA} durationInFrames={900} fps={30} width={1080} height={1920} />
    <Composition id="B" component={VideoB} durationInFrames={750} fps={30} width={1080} height={1920} />
    <Composition id="C" component={VideoC} durationInFrames={1050} fps={30} width={1080} height={1920} />
  </>
);
