import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcryptjs";
import { storage } from "../storage";

// Admin credentials - should be set via environment variables
const ADMIN_EMAIL = process.env.ADMIN_EMAIL!;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD!;

// Helper function to get admin password hash
async function getAdminPasswordHash(): Promise<string> {
    if (process.env.ADMIN_PASSWORD_HASH) {
        return process.env.ADMIN_PASSWORD_HASH;
    }
    // Hash the admin password (only done once, cached)
    return await bcrypt.hash(ADMIN_PASSWORD, 10);
}

// Cache the password hash on startup
let cachedPasswordHash: string | null = null;
const getCachedPasswordHash = async (): Promise<string> => {
    if (!cachedPasswordHash) {
        cachedPasswordHash = await getAdminPasswordHash();
        console.log(`✅ Admin authentication configured for: ${ADMIN_EMAIL}`);
    }
    return cachedPasswordHash;
};

/**
 * Configure Passport.js with Local Strategy for admin authentication
 */
export function configurePassport() {
    // Configure Passport Local Strategy for single admin user
    passport.use(
        new LocalStrategy(
            {
                usernameField: "email",
                passwordField: "password",
            },
            async (email, password, done) => {
                try {
                    // Only allow admin email
                    if (email !== ADMIN_EMAIL) {
                        return done(null, false, { message: "Invalid email or password" });
                    }

                    // Get admin password hash (cached)
                    const adminPasswordHash = await getCachedPasswordHash();

                    // Verify password
                    const isValid = await bcrypt.compare(password, adminPasswordHash);
                    if (!isValid) {
                        return done(null, false, { message: "Invalid email or password" });
                    }

                    // Return simple admin user object (no database interaction)
                    const adminUser = {
                        id: "admin",
                        email: ADMIN_EMAIL,
                        role: "admin",
                        isAdmin: true
                    };

                    return done(null, adminUser);
                } catch (error) {
                    console.error("Authentication error:", error);
                    return done(error);
                }
            }
        )
    );

    // Serialize user to session
    passport.serializeUser((user: any, done) => {
        done(null, user.id);
    });

    // Deserialize user from session
    passport.deserializeUser(async (id: string, done) => {
        try {
            // Simple admin user - no database lookup needed
            if (id === "admin") {
                done(null, {
                    id: "admin",
                    email: ADMIN_EMAIL,
                    role: "admin",
                    isAdmin: true
                });
                return;
            }

            // For database users, fetch from database
            const user = await storage.getUser(id);
            if (!user) {
                return done(null, false);
            }

            done(null, user);
        } catch (error) {
            console.error("Deserialize user error:", error);
            done(error);
        }
    });
}

/**
 * Get the admin email (for use in routes)
 */
export function getAdminEmail(): string {
    return ADMIN_EMAIL;
}

