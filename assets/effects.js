(() => {
  const { animate, inView, hover, press } = window.Motion;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 700px)');
  const ease = [0.22, 1, 0.36, 1];
  const cleanups = [];
  const running = new Map();
  const pending = new Set();
  let mounted = false;

  function play(element, values, options) {
    running.get(element)?.cancel();
    const animation = animate(element, values, { ease, ...options });
    running.set(element, animation);
  }

  function configure() {
    cleanups.splice(0).forEach(cleanup => cleanup());
    for (const [element, animation] of running) {
      animation.cancel();
      element.style.removeProperty('opacity');
      element.style.removeProperty('transform');
    }
    running.clear();
    for (const element of pending) element.style.removeProperty('opacity');
    pending.clear();
    if (preference.matches || mounted) return;
    mounted = true;

    function enter(element, { hero = false, media = false, stagger = 0 } = {}) {
      const offset = phone.matches ? 8 : 12;
      const transform = media ? 'scale(0.98)' : 'translateY(' + offset + 'px)';
      const rest = media ? 'scale(1)' : 'translateY(0px)';
      const reveal = () => {
        pending.delete(element);
        element.style.removeProperty('opacity');
        play(element, { opacity: [0, 1], transform: [transform, rest] }, {
          duration: hero ? .8 : 1,
          delay: hero ? 0 : .1 + (phone.matches ? 0 : stagger)
        });
      };
      if (hero) {
        reveal();
      } else {
        const amount = element.getBoundingClientRect().height > innerHeight ? 'any' : .15;
        cleanups.push(inView(element, reveal, { amount }));
      }
    }

    enter(document.querySelector('.hero'), { hero: true });
    for (const selector of phone.matches ? ['.statement .wrap', '.contact .wrap'] : ['.statement .wrap', '.services .split', '.order', '.process-heading', '.faq .wrap', '.visit .wrap', '.contact .wrap', '.cards article > div']) {
      document.querySelectorAll(selector).forEach(element => enter(element));
    }
    if (!phone.matches) {
      document.querySelectorAll('.cards img').forEach((image, index) => enter(image, { media: true, stagger: index * .1 }));
      document.querySelectorAll('.steps li').forEach((step, index) => enter(step, { stagger: index * .1 }));
    }

    document.querySelectorAll('.cta, .cards button').forEach(element => {
      const feedback = scale => play(element, { scale }, { duration: .25 });
      let hovered = false;
      let pressed = false;
      cleanups.push(
        hover(element, () => {
          hovered = true;
          if (!pressed) feedback(1.01);
          return () => {
            hovered = false;
            if (!pressed) feedback(1);
          };
        }),
        press(element, () => {
          pressed = true;
          feedback(.99);
          return () => {
            pressed = false;
            feedback(hovered ? 1.01 : 1);
          };
        })
      );
    });
  }

  preference.addEventListener('change', configure);
  configure();
})();
