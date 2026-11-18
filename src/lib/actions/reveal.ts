import { inView, animate } from 'motion';

export interface RevealOptions {
	delay?: number;
	y?: number;
	duration?: number;
}

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (reduce) return;

	const y = options.y ?? 16;
	node.style.opacity = '0';
	node.style.transform = `translateY(${y}px)`;

	const stop = inView(
		node,
		() => {
			animate(
				node,
				{ opacity: [0, 1], transform: [`translateY(${y}px)`, 'translateY(0px)'] } as any,
				{ duration: options.duration ?? 0.6, delay: options.delay ?? 0, easing: [0.16, 1, 0.3, 1] } as any
			);
			stop();
		},
		{ margin: '-8% 0px -8% 0px' }
	);

	return { destroy: stop };
}