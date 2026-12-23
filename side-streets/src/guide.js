const rows = [
  [
    ['Move', 'W A S D', 'Left stick', 'Left pad'],
    ['Look & aim', 'Drag / I J K L', 'Right stick', 'Swipe right side'],
    ['Use, lift, load, drive', 'E', 'North', 'Gold button'],
    ['Push, throw, unload', 'F', 'West', 'Action button'],
    ['Run', 'Shift', 'East / R2', 'Run / full tilt'],
    ['Jump', 'Space', 'South', 'Jump'],
    ['Change view', 'C', 'R1', 'Camera icon'],
  ],
  [
    ['Steer', 'A D', 'Left stick', 'Left pad'],
    ['Accelerate', 'W', 'R2 / South', 'Gas'],
    ['Brake & reverse', 'S', 'L2', 'Brake'],
    ['Handbrake', 'Space', 'L1', 'Slide'],
    ['Exit', 'E', 'North / East', 'Exit'],
    ['Horn, garage, service', 'F', 'West', 'Horn / service'],
    ['Headlights', 'H', 'Press left stick', 'Light icon'],
  ],
];
const tips = {
  keys: 'Press M or Esc for the map. Approach an object and face it. Hold F to aim a throw. Release for power. Hold the brake after stopping to reverse.',
  pad: 'Press + or Start for the map. Use the D-pad to navigate menus. South, East, West and North mean the bottom, right, left and top face buttons. Hold West to aim, release to throw.',
  touch:
    'Tap pause for the map. Drag on the right to look around. Hold Throw to aim and release to throw. To load a car, bring the item alongside it. Steering softens at speed. Hold Slide to drift.',
};
export function guide(mode) {
  const pos = { keys: 1, pad: 2, touch: 3 }[mode];
  document.getElementById('guide').innerHTML = rows
    .map(
      (list, j) =>
        '<div><h3>' +
        (j ? 'In the car' : 'On foot') +
        '</h3>' +
        list
          .map(
            (group) =>
              '<div class="line"><span>' + group[0] + '</span><kbd>' + group[pos] + '</kbd></div>'
          )
          .join('') +
        '</div>'
    )
    .join('');
  document
    .querySelectorAll('[data-scheme]')
    .forEach((el) => el.classList.toggle('selected', el.dataset.scheme === mode));
  const travel = document.body.classList.contains('coastal')
    ? ' On the map, use Directions to drive to a stop or Visit to start there on foot.'
    : '';
  document.getElementById('schemeTip').textContent = tips[mode] + travel;
}
