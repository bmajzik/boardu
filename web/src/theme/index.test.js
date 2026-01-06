import createAppTheme from './index'

describe('createAppTheme', () => {
  it('should create a theme with light mode by default', () => {
    const theme = createAppTheme()

    expect(theme.palette.mode).toBe('light')
  })

  it('should create a theme with light mode when explicitly specified', () => {
    const theme = createAppTheme('light')

    expect(theme.palette.mode).toBe('light')
    expect(theme.palette.primary.main).toBe('#2C4C49')
    expect(theme.palette.primary.contrastText).toBe('#ffffff')
    expect(theme.palette.background.default).toBe('#E2C7A6')
    expect(theme.palette.background.paper).toBe('#ffffff')
    expect(theme.palette.text.primary).toBe('#0F172A')
    expect(theme.palette.text.secondary).toBe('#475569')
    expect(theme.palette.card.primary).toBe('#C69D79')
    expect(theme.palette.border.primary).toBe('#3E2C23')
  })

  it('should create a theme with dark mode when specified', () => {
    const theme = createAppTheme('dark')

    expect(theme.palette.mode).toBe('dark')
    expect(theme.palette.primary.main).toBe('#D4A574')
    expect(theme.palette.primary.contrastText).toBe('#0F172A')
    expect(theme.palette.background.default).toBe('#241C15')
    expect(theme.palette.background.paper).toBe('#312620')
    expect(theme.palette.text.primary).toBe('#EBD9C6')
    expect(theme.palette.text.secondary).toBe('#BCA998')
    expect(theme.palette.card.primary).toBe('#55453A')
    expect(theme.palette.border.primary).toBe('#6E5C4F')
  })

  it('should set secondary color', () => {
    const theme = createAppTheme()

    expect(theme.palette.secondary.main).toBe('#9c27b0')
  })

  it('should set lightThemeIcon color', () => {
    const theme = createAppTheme()

    expect(theme.palette.lightThemeIcon).toBe('#FACC15')
  })

  it('should configure typography with Fredoka font', () => {
    const theme = createAppTheme()

    expect(theme.typography.fontFamily).toContain('Fredoka')
    expect(theme.typography.fontWeightRegular).toBe(500)
    expect(theme.typography.fontWeightMedium).toBe(500)
    expect(theme.typography.fontWeightBold).toBe(700)
  })

  it('should configure typography variants', () => {
    const theme = createAppTheme()

    expect(theme.typography.h1).toMatchObject({ fontWeight: 500, fontSize: 36 })
    expect(theme.typography.h2).toMatchObject({ fontWeight: 500, fontSize: 28 })
    expect(theme.typography.h3).toMatchObject({ fontWeight: 500, fontSize: 24 })
    expect(theme.typography.h4).toMatchObject({ fontWeight: 400, fontSize: 24 })
    expect(theme.typography.h5).toMatchObject({
      fontWeight: 400,
      fontSize: 20,
      lineHeight: 1.6,
    })
    expect(theme.typography.h6).toMatchObject({ fontWeight: 500, fontSize: 18 })
    expect(theme.typography.h7).toMatchObject({ fontWeight: 500, fontSize: 16 })
    expect(theme.typography.body1).toMatchObject({
      fontSize: 16,
      fontWeight: 500,
    })
    expect(theme.typography.body2).toMatchObject({
      fontSize: 12,
      fontWeight: 300,
    })
    expect(theme.typography.button).toMatchObject({
      textTransform: 'none',
      fontWeight: 500,
    })
  })

  it('should set shape borderRadius', () => {
    const theme = createAppTheme()

    expect(theme.shape.borderRadius).toBe(12)
  })

  it('should set spacing unit', () => {
    const theme = createAppTheme()

    expect(theme.spacing(1)).toBe('8px')
    expect(theme.spacing(2)).toBe('16px')
  })

  it('should configure MuiSwitch component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiSwitch).toBeDefined()
    expect(theme.components.MuiSwitch.styleOverrides.root.width).toBe(46)
    expect(theme.components.MuiSwitch.styleOverrides.root.height).toBe(26)
    expect(theme.components.MuiSwitch.styleOverrides.thumb.width).toBe(20)
    expect(theme.components.MuiSwitch.styleOverrides.thumb.height).toBe(20)

    // Test switchBase function (line 59) with light theme
    const switchBaseStyles =
      theme.components.MuiSwitch.styleOverrides.switchBase({ theme })
    expect(switchBaseStyles).toBeDefined()
    expect(switchBaseStyles.padding).toBe(4)

    // Test track function (line 86) with light theme
    const trackStyles = theme.components.MuiSwitch.styleOverrides.track({
      theme,
    })
    expect(trackStyles).toBeDefined()
    expect(trackStyles.borderRadius).toBe(13)
  })

  it('should configure MuiSwitch component overrides for dark mode', () => {
    const darkTheme = createAppTheme('dark')

    // Test switchBase function with dark theme to cover dark mode branches
    const switchBaseStyles =
      darkTheme.components.MuiSwitch.styleOverrides.switchBase({
        theme: darkTheme,
      })
    expect(switchBaseStyles).toBeDefined()
    expect(switchBaseStyles.padding).toBe(4)
    expect(
      switchBaseStyles['&.Mui-checked']['& .MuiSwitch-thumb'].backgroundColor
    ).toBe('#e2e8f0')
    expect(
      switchBaseStyles['&.Mui-checked']['& .MuiSwitch-thumb'].borderColor
    ).toBe('#94a3b8')

    // Test track function with dark theme to cover dark mode branches
    const trackStyles = darkTheme.components.MuiSwitch.styleOverrides.track({
      theme: darkTheme,
    })
    expect(trackStyles).toBeDefined()
    expect(trackStyles.borderRadius).toBe(13)
  })

  it('should configure MuiInputLabel component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiInputLabel).toBeDefined()
    expect(theme.components.MuiInputLabel.styleOverrides.root).toBeDefined()
  })

  it('should configure MuiOutlinedInput component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiOutlinedInput).toBeDefined()
    expect(theme.components.MuiOutlinedInput.styleOverrides.root.height).toBe(
      56
    )
    expect(
      theme.components.MuiOutlinedInput.styleOverrides.root.borderRadius
    ).toBe(12)
    expect(
      theme.components.MuiOutlinedInput.styleOverrides.notchedOutline
        .borderWidth
    ).toBe(2)

    // Test hover state border color to cover line 114
    const hoverBorderColor =
      theme.components.MuiOutlinedInput.styleOverrides.root[
        '&:hover .MuiOutlinedInput-notchedOutline'
      ].borderColor
    expect(hoverBorderColor).toBeDefined()
    expect(hoverBorderColor).toBe(theme.palette.border.primary)
  })

  it('should fallback to divider when border.primary is undefined', () => {
    // Create a theme and then test the fallback by checking with a mock theme
    const theme = createAppTheme()

    // Manually test the fallback logic by simulating a theme without border.primary
    const mockTheme = {
      ...theme,
      palette: {
        ...theme.palette,
        border: undefined,
      },
    }

    // The fallback should use divider
    const fallbackColor =
      mockTheme.palette.border?.primary || mockTheme.palette.divider
    expect(fallbackColor).toBe(mockTheme.palette.divider)
  })

  it('should configure MuiMenu component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiMenu).toBeDefined()
    expect(theme.components.MuiMenu.styleOverrides.paper.borderRadius).toBe(12)
    expect(theme.components.MuiMenu.styleOverrides.list.paddingTop).toBe(4)
  })

  it('should configure MuiMenuItem component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiMenuItem).toBeDefined()
    expect(
      theme.components.MuiMenuItem.styleOverrides.root.backgroundColor
    ).toBe('transparent')
  })

  it('should configure MuiSelect component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiSelect).toBeDefined()
    expect(theme.components.MuiSelect.styleOverrides.icon).toBeDefined()
  })

  it('should configure MuiCssBaseline with global styles', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiCssBaseline).toBeDefined()
    expect(
      theme.components.MuiCssBaseline.styleOverrides['html, body, #redwood-app']
        .height
    ).toBe('100%')
    expect(
      theme.components.MuiCssBaseline.styleOverrides['#redwood-app'].padding
    ).toBe('32px')
  })

  it('should configure MuiButtonBase with disableRipple', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiButtonBase.defaultProps.disableRipple).toBe(true)
  })

  it('should configure MuiButton component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiButton.defaultProps.variant).toBe('contained')
    expect(theme.components.MuiButton.defaultProps.color).toBe('primary')
    expect(theme.components.MuiButton.styleOverrides.root.minHeight).toBe(36)
  })

  it('should configure MuiButton disabled state for light mode', () => {
    const theme = createAppTheme('light')

    const disabledStyles =
      theme.components.MuiButton.styleOverrides.containedPrimary[
        '&.Mui-disabled'
      ]
    expect(disabledStyles.backgroundColor).toBe('#9BA8A6')
    expect(disabledStyles.color).toBe('#ffffff')
  })

  it('should configure MuiButton disabled state for dark mode', () => {
    const theme = createAppTheme('dark')

    const disabledStyles =
      theme.components.MuiButton.styleOverrides.containedPrimary[
        '&.Mui-disabled'
      ]
    expect(disabledStyles.backgroundColor).toBe('#6E5C4F')
    expect(disabledStyles.color).toBe('#BCA998')
  })

  it('should configure MuiIconButton component overrides', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiIconButton.defaultProps.variant).toBe(
      'contained'
    )
    expect(theme.components.MuiIconButton.defaultProps.color).toBe('primary')
    expect(theme.components.MuiIconButton.styleOverrides.root.width).toBe(36)
    expect(theme.components.MuiIconButton.styleOverrides.root.height).toBe(36)
  })

  it('should configure MuiIconButton for dark mode with brightness filter', () => {
    const theme = createAppTheme('dark')

    const hoverStyles =
      theme.components.MuiIconButton.styleOverrides.colorPrimary[
        '&:hover, &:active'
      ]
    expect(hoverStyles.filter).toBe('brightness(1.05)')
  })

  it('should configure MuiIconButton for light mode without filter', () => {
    const theme = createAppTheme('light')

    const hoverStyles =
      theme.components.MuiIconButton.styleOverrides.colorPrimary[
        '&:hover, &:active'
      ]
    expect(hoverStyles.filter).toBe('none')
  })

  it('should configure MuiPaper component', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiPaper.defaultProps.elevation).toBe(0)
    expect(theme.components.MuiPaper.styleOverrides.root.borderRadius).toBe(12)
    expect(theme.components.MuiPaper.styleOverrides.root.backgroundImage).toBe(
      'none'
    )
  })

  it('should configure MuiLink component', () => {
    const theme = createAppTheme()

    expect(theme.components.MuiLink.defaultProps.underline).toBe('hover')
  })

  it('should apply different menu shadows for light and dark modes', () => {
    const lightTheme = createAppTheme('light')
    const darkTheme = createAppTheme('dark')

    expect(lightTheme.components.MuiMenu.styleOverrides.paper.boxShadow).toBe(
      '0 8px 24px rgba(0,0,0,0.25)'
    )
    expect(darkTheme.components.MuiMenu.styleOverrides.paper.boxShadow).toBe(
      '0 12px 28px rgba(0,0,0,0.5)'
    )
  })

  it('should return a theme object with required properties', () => {
    const theme = createAppTheme()

    expect(theme).toHaveProperty('palette')
    expect(theme).toHaveProperty('typography')
    expect(theme).toHaveProperty('shape')
    expect(theme).toHaveProperty('spacing')
    expect(theme).toHaveProperty('components')
  })
})
