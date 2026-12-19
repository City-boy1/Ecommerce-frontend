exit 0
[stdout cut: the last 4000 of 20482 bytes]
y={category._id || category.slug}
                        to={catTo(category)}
                        className={`mobile-menu-link nav-cat-sub ${
                          isCurrentCat(category) ? "mobile-menu-link-active" : ""
                        }`}
                        onClick={() => setMenuOpen(false)}
                      >
                        {category.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={item.key}
                to={item.to}
                className={`mobile-menu-link ${
                  active[item.key] ? "mobile-menu-link-active" : ""
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            )
          )}

          <Link
            to="/about"
            className="mobile-menu-link"
            onClick={() => setMenuOpen(false)}
          >
            About us
          </Link>

          <div className="mobile-menu-section-label">Help & information</div>
          <Link to="/help" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Help centre</Link>
          <Link to="/terms" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Terms of use</Link>
          <Link to="/privacy" className="mobile-menu-link" onClick={() => setMenuOpen(false)}>Privacy policy</Link>

          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="mobile-menu-link"
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                to="/dashboard/profile"
                className="mobile-menu-link"
                onClick={() => setMenuOpen(false)}
              >
                My profile
              </Link>
              {isSeller && (
                <>
                  <Link
                    to="/dashboard/sales"
                    className="mobile-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    Incoming orders
                  </Link>
                  <Link
                    to="/dashboard/store"
                    className="mobile-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    My store
                  </Link>
                </>
              )}
              {canBuy && (
                <Link
                  to="/dashboard/orders"
                  className="mobile-menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {isSeller ? "My purchases" : "My orders"}
                </Link>
              )}
              {isBuyer && (
                <Link
                  to="/become-seller"
                  className="mobile-menu-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Sell on Lumora
                </Link>
              )}
              <button
                type="button"
                className="mobile-logout"
                onClick={handleLogout}
              >
                Sign out
              </button>
            </>
          ) : (
            <div className="mobile-auth-actions">
              <Link
                to="/auth/login"
                className="mobile-login-button"
                state={{ from: location }}
                onClick={() => setMenuOpen(false)}
              >
                Log in
              </Link>
              <Link
                to="/auth/signup"
                className="mobile-signup-button"
                state={{ from: location }}
                onClick={() => setMenuOpen(false)}
              >
                Create account
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}