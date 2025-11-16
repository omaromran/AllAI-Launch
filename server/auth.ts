import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler, Request, Response, NextFunction } from "express";
import connectPg from "connect-pg-simple";
import { configurePassport, getAdminEmail } from "./utils/passport";
import { generateAdminToken, verifyAdminToken, extractTokenFromHeader } from "./utils/jwt";
import { storage } from "./storage";
import { findUserByEmail, verifyPassword, hashPassword, getUserRole, isRoleAllowed } from "./utils/authHelpers";
import { db } from "./db";
import { users, organizationMembers, vendors } from "@shared/schema";
import { eq } from "drizzle-orm";

export function getSession() {
    const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
    
    // Check if DATABASE_URL is set and valid
    let sessionStore: any = undefined;
    if (process.env.DATABASE_URL) {
        try {
            const pgStore = connectPg(session);
            sessionStore = new pgStore({
                conString: process.env.DATABASE_URL,
                createTableIfMissing: true, // Create table if missing
                ttl: sessionTtl,
                tableName: "sessions",
            });
        } catch (error) {
            console.error("Failed to initialize session store:", error);
            console.warn("Falling back to memory store for sessions");
        }
    } else {
        console.warn("DATABASE_URL not set, using memory store for sessions");
    }

    const isProduction: boolean = process.env.NODE_ENV === 'production';

    return session({
        secret: process.env.SESSION_SECRET || "default-secret-change-in-production",
        store: sessionStore, // Will use memory store if undefined
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: isProduction, // Only use secure cookies in production
            maxAge: sessionTtl,
        },
    });
}

export async function setupAuth(app: Express) {
    app.set("trust proxy", 1);
    app.use(getSession());
    app.use(passport.initialize());
    app.use(passport.session());

    // Configure Passport strategies
    configurePassport();

    // Admin login route - JWT based (no database session)
    app.post("/api/auth/login",
        passport.authenticate("local", { session: false, failWithError: true }),
        (req: Request, res: Response, next: NextFunction) => {
            // This middleware only runs if authentication succeeded
            if (!req.user) {
                return res.status(401).json({ message: "Invalid credentials" });
            }

            // Check if this is an admin user
            const user = req.user as any;
            if (user.id === "admin" && user.isAdmin) {
                // Generate JWT token for admin (no session storage)
                const token = generateAdminToken(user.email);
                
                if (!res.headersSent) {
                    return res.json({
                        message: "Login successful",
                        user: {
                            id: user.id,
                            email: user.email,
                            role: user.role,
                            isAdmin: user.isAdmin,
                        },
                        token, // Return JWT token
                    });
                }
            } else {
                // For non-admin users, use session-based auth (existing behavior)
                req.login(req.user, (err: Error | null) => {
                    if (err) {
                        console.error("Session creation error:", err);
                        if (!res.headersSent) {
                            return res.status(500).json({ message: "Login failed", error: err.message });
                        }
                        return;
                    }
                    if (!res.headersSent) {
                        return res.json({ message: "Login successful", user: req.user });
                    }
                });
            }
        },
        (err: any, req: Request, res: Response, next: NextFunction) => {
            // Error handling middleware for authentication failures
            if (err) {
                console.error("Login error:", err);
                if (!res.headersSent) {
                    return res.status(401).json({ message: err.message || "Invalid credentials" });
                }
                return;
            }
            next(err);
        }
    );

    // Logout route - handles both JWT (admin) and session (other users)
    app.post("/api/auth/logout", (req, res) => {
        // For session-based users, destroy session
        if (req.isAuthenticated()) {
            req.logout((err: Error | null) => {
                if (err) {
                    console.error("Logout error:", err);
                    return res.status(500).json({ message: "Logout failed" });
                }
                res.json({ message: "Logout successful" });
            });
        } else {
            // For JWT-based admin users, token is cleared on frontend
            // Just return success
            res.json({ message: "Logout successful" });
        }
    });

    // Redirect /api/login to frontend login page for backward compatibility
    app.get("/api/login", (req, res) => {
        res.redirect("/login");
    });

    // GET /api/logout - redirect to POST endpoint or frontend
    app.get("/api/logout", (req, res) => {
        // For JWT admin users, just redirect to login (token cleared on frontend)
        // For session users, they should use POST /api/auth/logout
        res.redirect("/login");
    });

    // Landlord Registration
    app.post("/api/auth/register/landlord", async (req: Request, res: Response) => {
        try {
            const { email, password, firstName, lastName } = req.body;

            if (!email || !password || !firstName || !lastName) {
                return res.status(400).json({ message: "All fields are required" });
            }

            if (password.length < 8) {
                return res.status(400).json({ message: "Password must be at least 8 characters" });
            }

            // Check if user already exists
            const existingUser = await findUserByEmail(email);
            if (existingUser) {
                return res.status(400).json({ message: "Email already registered" });
            }

            // Hash password
            const passwordHash = await hashPassword(password);

            // Create user
            const user = await storage.upsertUser({
                email,
                passwordHash,
                firstName,
                lastName,
            });

            // Create organization for landlord
            const org = await storage.createOrganization({
                name: `${firstName}'s Properties`,
                ownerId: user.id,
            });

            // Add user as admin member of organization
            await db.insert(organizationMembers).values({
                orgId: org.id,
                userId: user.id,
                role: "admin",
            });

            // Auto-login after registration
            req.login(user, (err: Error | null) => {
                if (err) {
                    console.error("Session creation error:", err);
                    return res.status(500).json({ message: "Registration successful but login failed" });
                }
                return res.json({ message: "Registration successful", user });
            });
        } catch (error: any) {
            console.error("Registration error:", error);
            res.status(500).json({ message: error.message || "Registration failed" });
        }
    });

    // Landlord Login
    app.post("/api/auth/login/landlord", async (req: Request, res: Response) => {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ message: "Email and password are required" });
            }

            const user = await findUserByEmail(email);
            if (!user || !user.passwordHash) {
                return res.status(401).json({ message: "Invalid email or password" });
            }

            const isValid = await verifyPassword(password, user.passwordHash);
            if (!isValid) {
                return res.status(401).json({ message: "Invalid email or password" });
            }

            // Check if user is a landlord
            const roleInfo = await getUserRole(user.id);
            if (!roleInfo || !isRoleAllowed(roleInfo.role, "landlord")) {
                return res.status(403).json({ message: "Access denied. This account is not a landlord account." });
            }

            req.login(user, (err: Error | null) => {
                if (err) {
                    console.error("Session creation error:", err);
                    return res.status(500).json({ message: "Login failed" });
                }
                return res.json({ message: "Login successful", user });
            });
        } catch (error: any) {
            console.error("Login error:", error);
            res.status(500).json({ message: error.message || "Login failed" });
        }
    });

    // Contractor Login
    app.post("/api/auth/login/contractor", async (req: Request, res: Response) => {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ message: "Email and password are required" });
            }

            const user = await findUserByEmail(email);
            if (!user || !user.passwordHash) {
                return res.status(401).json({ message: "Invalid email or password" });
            }

            const isValid = await verifyPassword(password, user.passwordHash);
            if (!isValid) {
                return res.status(401).json({ message: "Invalid email or password" });
            }

            // Check if user is a contractor
            const roleInfo = await getUserRole(user.id);
            if (!roleInfo || !isRoleAllowed(roleInfo.role, "contractor")) {
                return res.status(403).json({ message: "Access denied. This account is not a contractor account." });
            }

            req.login(user, (err: Error | null) => {
                if (err) {
                    console.error("Session creation error:", err);
                    return res.status(500).json({ message: "Login failed" });
                }
                return res.json({ message: "Login successful", user });
            });
        } catch (error: any) {
            console.error("Login error:", error);
            res.status(500).json({ message: error.message || "Login failed" });
        }
    });

    // Tenant Login
    app.post("/api/auth/login/tenant", async (req: Request, res: Response) => {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ message: "Email and password are required" });
            }

            const user = await findUserByEmail(email);
            if (!user || !user.passwordHash) {
                return res.status(401).json({ message: "Invalid email or password" });
            }

            const isValid = await verifyPassword(password, user.passwordHash);
            if (!isValid) {
                return res.status(401).json({ message: "Invalid email or password" });
            }

            // Check if user is a tenant
            const roleInfo = await getUserRole(user.id);
            if (!roleInfo || !isRoleAllowed(roleInfo.role, "tenant")) {
                return res.status(403).json({ message: "Access denied. This account is not a tenant account." });
            }

            req.login(user, (err: Error | null) => {
                if (err) {
                    console.error("Session creation error:", err);
                    return res.status(500).json({ message: "Login failed" });
                }
                return res.json({ message: "Login successful", user });
            });
        } catch (error: any) {
            console.error("Login error:", error);
            res.status(500).json({ message: error.message || "Login failed" });
        }
    });

    // Get current user route - supports both JWT (admin) and session (other users)
    app.get("/api/auth/user", async (req: any, res) => {
        try {
            // First check for JWT token (admin users)
            const authHeader = req.headers.authorization;
            const token = extractTokenFromHeader(authHeader);
            
            if (token) {
                const adminPayload = verifyAdminToken(token);
                if (adminPayload && adminPayload.id === "admin") {
                    return res.json({
                        id: adminPayload.id,
                        email: adminPayload.email,
                        role: adminPayload.role,
                        isAdmin: adminPayload.isAdmin,
                    });
                }
            }

            // Fall back to session-based authentication (for non-admin users)
            if (req.isAuthenticated()) {
                const userId = req.user?.id;

                // Handle admin user from session (backward compatibility)
                if (userId === "admin") {
                    return res.json({
                        id: "admin",
                        email: getAdminEmail(),
                        role: "admin",
                        isAdmin: true
                    });
                }

                // Get user from database
                const user = await storage.getUser(userId);
                if (!user) {
                    return res.status(404).json({ message: "User not found" });
                }

                // Get user role
                const roleInfo = await getUserRole(userId);

                return res.json({
                    ...user,
                    role: roleInfo?.role || "unknown",
                    orgId: roleInfo?.orgId,
                });
            }

            // No valid authentication
            return res.status(401).json({ message: "Unauthorized" });
        } catch (error) {
            console.error("Error fetching user:", error);
            res.status(500).json({ message: "Failed to fetch user" });
        }
    });
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
    // First check for JWT token (admin users)
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);
    
    if (token) {
        const adminPayload = verifyAdminToken(token);
        if (adminPayload && adminPayload.id === "admin") {
            // Attach admin user to request
            (req as any).user = {
                id: adminPayload.id,
                email: adminPayload.email,
                role: adminPayload.role,
                isAdmin: adminPayload.isAdmin,
            };
            return next();
        }
    }

    // Fall back to session-based authentication (for non-admin users)
    if (req.isAuthenticated()) {
        return next();
    }
    
    return res.status(401).json({ message: "Unauthorized" });
};
