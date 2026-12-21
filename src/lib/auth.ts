import { betterAuth } from "better-auth";
import {tanstackStartCookies} from "better-auth/tanstack-start";
import {Pool} from "pg";

/** The site's own database, where sign-ins (and their Discord avatars) are kept. */
export const authDatabase = new Pool({
    host: process.env.POSTGRES_HOST,
    port: process.env.POSTGRES_PORT as unknown as number,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DATABASE,
    options: "-c search_path=better_auth",
});

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    trustedOrigins: [process.env.BETTER_AUTH_URL as string],

    advanced: {
        trustedProxyHeaders: true,
    },

    database: authDatabase,

    socialProviders: {
        discord: {
            clientId: process.env.DISCORD_CLIENT_ID as string,
            clientSecret: process.env.DISCORD_CLIENT_SECRET as string,
            redirectURI: `${process.env.BETTER_AUTH_URL}/api/auth/callback/discord`,
            mapProfileToUser: ((profile) => {
                return {
                    discord_id: `${profile.id}`,
                    username: profile.username,
                    nick: profile.display_name ?? profile.global_name ?? profile.username,
                    banner: profile.banner,
                    banner_color: profile.banner_color,
                    decoration: profile.avatar_decoration_data
                }
            })
        },
    },

    user: {
        additionalFields: {
            discord_id: {type: "string"},
            username: {type: "string"},
            nick: {type: "string", required: false},
            banner: {type: "string", required: false},
            banner_color: {type: "string", required: false},
            decoration: {type: "string", required: false},
        }
    },

    plugins: [tanstackStartCookies()] // make sure this is the last plugin in the array
})