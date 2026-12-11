import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	/* config options here */
	allowedDevOrigins: ['192.168.1.36'],
	images: {
		remotePatterns: [
			{
				protocol: 'https',
				hostname: 'api.dicebear.com',
				pathname: '/**',
			},
			// MagicFrame (self-hosted media). MediaImage resizes these through MagicFrame itself.
			{
				protocol: 'https',
				hostname: 'frame.magicwebs.ai',
				pathname: '/**',
			},
			{
				protocol: 'https',
				hostname: 'media.magicwebs.ai',
				pathname: '/**',
			},
		],
	},
};

export default nextConfig;
