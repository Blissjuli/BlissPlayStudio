window.BlockDefs = (function () {
  'use strict';

  const CATS = {
    motion: 'Motion',
    looks: 'Looks',
    sound: 'Sound',
    events: 'Events',
    control: 'Control',
    sensing: 'Sensing',
    operators: 'Operators',
    variables: 'Variables',
    myblocks: 'My Blocks'
  };

  const CAT_COLOR = {
    motion: '#3f7be8',
    looks: '#9d55d6',
    sound: '#e05db0',
    events: '#e8b73c',
    control: '#e8803c',
    sensing: '#3fb4d6',
    operators: '#46b964',
    variables: '#e8733b',
    myblocks: '#d65b6b'
  };

  const CAT_ICON = {
    motion: '🔄',
    looks: '🖼️',
    sound: '🔊',
    events: '🏁',
    control: '🔁',
    sensing: '📡',
    operators: '🔢',
    variables: '📦',
    myblocks: '🧩'
  };

  // Block shape types
  const HAT = 'hat';
  const STACK = 'stack';
  const C = 'c';
  const REPORTER = 'reporter';
  const BOOLEAN = 'boolean';

  // Block definition structure:
  // { id, cat, shape, label (array of parts: string | {input,type} | {select,options} | {flag,label}), hidden? }

  function txt(s) { return { type: 'text', value: s }; }
  function numInput() { return { type: 'num' }; }
  function strInput() { return { type: 'str' }; }
  function select(options) { return { type: 'select', options: options }; }
  function flag(label) { return { type: 'flag', label: label }; }

  const motionDefs = [
    { id: 'move', shape: STACK, parts: [txt('move'), numInput(), txt('steps')] },
    { id: 'turnRight', shape: STACK, parts: [txt('turn'), numInput(), txt('clockwise')] },
    { id: 'turnLeft', shape: STACK, parts: [txt('turn'), numInput(), txt('counter-clockwise')] },
    { id: 'goTo', shape: STACK, parts: [txt('go to'), select(['random position', 'mouse-pointer', 'center'])] },
    { id: 'goToXY', shape: STACK, parts: [txt('go to x:'), numInput(), txt('y:'), numInput()] },
    { id: 'glideTo', shape: STACK, parts: [txt('glide'), numInput(), txt('secs to random position')] },
    { id: 'glideToXY', shape: STACK, parts: [txt('glide'), numInput(), txt('secs to x:'), numInput(), txt('y:'), numInput()] },
    { id: 'pointDir', shape: STACK, parts: [txt('point in direction'), numInput()] },
    { id: 'pointTowards', shape: STACK, parts: [txt('point towards'), select(['mouse-pointer', 'any direction'])] },
    { id: 'changeX', shape: STACK, parts: [txt('change x by'), numInput()] },
    { id: 'setX', shape: STACK, parts: [txt('set x to'), numInput()] },
    { id: 'changeY', shape: STACK, parts: [txt('change y by'), numInput()] },
    { id: 'setY', shape: STACK, parts: [txt('set y to'), numInput()] },
    { id: 'bounce', shape: STACK, parts: [txt('bounce on edge')] },
    { id: 'setRotStyle', shape: STACK, parts: [txt('set rotation style'), select(['left-right', 'don\'t rotate', 'all around'])] },
    { id: 'xpos', shape: REPORTER, parts: [txt('x position')] },
    { id: 'ypos', shape: REPORTER, parts: [txt('y position')] },
    { id: 'direction', shape: REPORTER, parts: [txt('direction')] }
  ];

  const looksDefs = [
    { id: 'say', shape: STACK, parts: [txt('say'), select(['Hello!', 'text', 'Hmm...'])] },
    { id: 'think', shape: STACK, parts: [txt('think'), select(['Hmm...', 'Hello!', 'text'])] },
    { id: 'show', shape: STACK, parts: [txt('show')] },
    { id: 'hide', shape: STACK, parts: [txt('hide')] },
    { id: 'switchCostume', shape: STACK, parts: [txt('switch costume to'), select(['costume1', 'costume2'])] },
    { id: 'nextCostume', shape: STACK, parts: [txt('next costume')] },
    { id: 'changeSize', shape: STACK, parts: [txt('change size by'), numInput()] },
    { id: 'setSize', shape: STACK, parts: [txt('set size to'), numInput(), txt('%')] },
    { id: 'changeEffect', shape: STACK, parts: [txt('change'), select(['color', 'brightness']), txt('effect by'), numInput()] },
    { id: 'setEffect', shape: STACK, parts: [txt('set'), select(['color', 'brightness']), txt('effect to'), numInput()] },
    { id: 'clearEffects', shape: STACK, parts: [txt('clear graphic effects')] },
    { id: 'goToLayer', shape: STACK, parts: [txt('go to'), select(['front', 'back']), txt('layer')] }
  ];

  const soundDefs = [
    { id: 'playSound', shape: STACK, parts: [txt('play sound'), select(['pop', 'meow'])] },
    { id: 'playSoundWait', shape: STACK, parts: [txt('play sound'), select(['pop', 'meow']), txt('until done')] },
    { id: 'stopSounds', shape: STACK, parts: [txt('stop all sounds')] },
    { id: 'changeVolume', shape: STACK, parts: [txt('change volume by'), numInput()] },
    { id: 'setVolume', shape: STACK, parts: [txt('set volume to'), numInput(), txt('%')] },
    { id: 'volume', shape: REPORTER, parts: [txt('volume')] }
  ];

  const eventsDefs = [
    { id: 'greenFlag', shape: HAT, parts: [flag('🏁'), txt('when'), txt('green flag clicked')] },
    { id: 'keyPressed', shape: HAT, parts: [flag('⌨️'), txt('when'), txt('key'), select(['space', 'up arrow', 'down arrow']), txt('pressed')] },
    { id: 'spriteClicked', shape: HAT, parts: [flag('🖱️'), txt('when this sprite clicked')] },
    { id: 'receive', shape: HAT, parts: [flag('📣'), txt('when I receive'), select(['message1'])] },
    { id: 'broadcast', shape: STACK, parts: [txt('broadcast'), select(['message1'])] }
  ];

  const controlDefs = [
    { id: 'wait', shape: STACK, parts: [txt('wait'), numInput(), txt('seconds')] },
    { id: 'repeat', shape: C, parts: [txt('repeat'), numInput()] },
    { id: 'forever', shape: C, parts: [txt('forever')] },
    { id: 'ifThen', shape: C, parts: [txt('if'), flag('◇'), txt('then')] },
    { id: 'ifElse', shape: C, parts: [txt('if'), flag('◇'), txt('then'), txt('else')] },
    { id: 'waitUntil', shape: STACK, parts: [txt('wait until'), flag('◇')] },
    { id: 'repeatUntil', shape: C, parts: [txt('repeat until'), flag('◇')] },
    { id: 'stop', shape: STACK, parts: [txt('stop'), select(['all', 'this script', 'other scripts'])] }
  ];

  const sensingDefs = [
    { id: 'ask', shape: STACK, parts: [txt('ask'), txt('What\'s your name?'), txt('and wait')] },
    { id: 'timer', shape: REPORTER, parts: [txt('timer')] },
    { id: 'mouseX', shape: REPORTER, parts: [txt('mouse x')] },
    { id: 'mouseY', shape: REPORTER, parts: [txt('mouse y')] },
    { id: 'keyPressedBool', shape: BOOLEAN, parts: [txt('key'), select(['space', 'up arrow']), txt('pressed?')] },
    { id: 'touching', shape: BOOLEAN, parts: [txt('touching'), select(['edge', 'mouse-pointer']), txt('?')] }
  ];

  const operatorsDefs = [
    { id: 'add', shape: REPORTER, parts: [numInput(), txt('+'), numInput()] },
    { id: 'subtract', shape: REPORTER, parts: [numInput(), txt('−'), numInput()] },
    { id: 'multiply', shape: REPORTER, parts: [numInput(), txt('×'), numInput()] },
    { id: 'divide', shape: REPORTER, parts: [numInput(), txt('÷'), numInput()] },
    { id: 'random', shape: REPORTER, parts: [txt('pick random'), numInput(), txt('to'), numInput()] },
    { id: 'gt', shape: BOOLEAN, parts: [numInput(), txt('>'), numInput()] },
    { id: 'lt', shape: BOOLEAN, parts: [numInput(), txt('<'), numInput()] },
    { id: 'equals', shape: BOOLEAN, parts: [numInput(), txt('='), numInput()] },
    { id: 'and', shape: BOOLEAN, parts: [flag('◇'), txt('and'), flag('◇')] },
    { id: 'or', shape: BOOLEAN, parts: [flag('◇'), txt('or'), flag('◇')] },
    { id: 'not', shape: BOOLEAN, parts: [txt('not'), flag('◇')] },
    { id: 'join', shape: REPORTER, parts: [txt('join'), strInput(), txt(''), strInput()] },
    { id: 'letter', shape: REPORTER, parts: [txt('letter'), numInput(), txt('of'), strInput()] },
    { id: 'length', shape: REPORTER, parts: [txt('length of'), strInput()] }
  ];

  const variablesDefs = [
    { id: 'makeVar', shape: STACK, special: 'makeVar', parts: [txt('Make a Variable')] },
    { id: 'setVar', shape: STACK, parts: [txt('set'), select(['my variable']), txt('to'), numInput()] },
    { id: 'changeVar', shape: STACK, parts: [txt('change'), select(['my variable']), txt('by'), numInput()] },
    { id: 'showVar', shape: STACK, parts: [txt('show variable'), select(['my variable'])] },
    { id: 'hideVar', shape: STACK, parts: [txt('hide variable'), select(['my variable'])] },
    { id: 'var', shape: REPORTER, parts: [select(['my variable'])] }
  ];

  const myblocksDefs = [
    { id: 'define', shape: HAT, special: 'define', parts: [flag('💠'), txt('define'), txt('my block')] },
    { id: 'call', shape: STACK, parts: [txt('my block')] }
  ];

  const ALL = {
    motion: motionDefs,
    looks: looksDefs,
    sound: soundDefs,
    events: eventsDefs,
    control: controlDefs,
    sensing: sensingDefs,
    operators: operatorsDefs,
    variables: variablesDefs,
    myblocks: myblocksDefs
  };

  function colorOf(cat) {
    return CAT_COLOR[cat] || '#888';
  }

  return {
    CATS, CAT_COLOR, CAT_ICON, HAT, STACK, C, REPORTER, BOOLEAN,
    ALL, colorOf
  };
})();
