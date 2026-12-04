// Works out the next Monday launch window from today's date, so the dates on
// the site are never in the past. server.js and build.js both use this.

function nextLaunchWindow(today = new Date()) {
  const launch = new Date(today);
  launch.setHours(0, 0, 0, 0);

  // getDay() is 0 for Sunday and 1 for Monday. If today is Monday that window
  // has already gone up, so we jump a full week instead of using today.
  const daysAhead = (8 - launch.getDay()) % 7 || 7;
  launch.setDate(launch.getDate() + daysAhead);

  function shift(days) {
    const d = new Date(launch);
    d.setDate(d.getDate() + days);
    return d;
  }

  const dayAndMonth = { month: 'short', day: 'numeric' };

  return {
    launchDay: launch.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
    launchShort: launch.toLocaleDateString('en-US', dayAndMonth),
    orderBy: shift(-3).toLocaleDateString('en-US', dayAndMonth),
    splashdown: shift(2).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    lastDelivered: shift(-12).toLocaleDateString('en-US', dayAndMonth)
  };
}

module.exports = nextLaunchWindow;
